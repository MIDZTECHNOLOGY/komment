const { timingSafeEqual, randomUUID } = require('node:crypto');
const { initialState, advanceState, applyAction } = require('../src/onlineState');
const { isVoiceId, VOICE_TYPES } = require('../src/voiceFormats');
const { isImageId, IMAGE_TYPES } = require('../src/imageFormats');
const { migrateLegacyBoundaryTopic, ensureHotGistConversation, ensureActiveMapDemoConversations, stateForActor } = require('./index');

const TABLE = 'komment_demo_state';
const BUCKET = 'komment-demo-media';
const MAX_ACTION_BYTES = 16 * 1024;

function getConfig() {
  const supabaseUrl = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const syncToken = process.env.KOMMENT_SYNC_TOKEN || '';
  if (!supabaseUrl || !supabaseKey || !syncToken)
    throw new Error('Staging API is missing SUPABASE_URL, a server-only Supabase key, or KOMMENT_SYNC_TOKEN.');
  let moderatorTokens = {};
  try {
    const parsed = JSON.parse(process.env.KOMMENT_MODERATOR_TOKENS || '{}');
    if (parsed && !Array.isArray(parsed) && typeof parsed === 'object')
      moderatorTokens = Object.fromEntries(Object.entries(parsed).filter(([id, token]) =>
        /^[A-Za-z0-9._-]{1,64}$/.test(id) && typeof token === 'string' && token.length >= 32));
  } catch { /* Invalid staff configuration safely disables staff authentication. */ }
  const moderationMode = process.env.KOMMENT_MODERATION_MODE === 'secure' ? 'secure' : 'demo';
  return { supabaseUrl, supabaseKey, syncToken, moderatorTokens, moderationMode };
}

function json(statusCode, body, headers = {}) {
  return { statusCode, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }, body: JSON.stringify(body) };
}

function apiHeaders(config, extra = {}) {
  const key = String(config.supabaseKey);
  const headers = { apikey: key, 'Content-Type': 'application/json', ...extra };
  // Current Supabase sb_* API keys are not JWTs. Sending one as a Bearer token
  // makes PostgREST reject the request; the apikey header is sufficient. Keep
  // the legacy service_role JWT in Authorization for existing deployments.
  if (!key.startsWith('sb_')) headers.Authorization = 'Bearer ' + key;
  return headers;
}

async function supabaseRequest(config, path, options = {}) {
  const response = await fetch(config.supabaseUrl + path, { ...options,
    headers: { ...apiHeaders(config), ...(options.headers || {}) } });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    const error = new Error('Supabase request failed (' + response.status + ').');
    error.status = response.status;
    error.detail = detail.slice(0, 500);
    throw error;
  }
  return response;
}

function initialStagingState(now = Date.now()) {
  let state = initialState(now);
  state = migrateLegacyBoundaryTopic(state);
  state = ensureHotGistConversation(state, now);
  return ensureActiveMapDemoConversations(state, now);
}

function encodePath(value) {
  return String(value).split('/').map(encodeURIComponent).join('/');
}

function storageUrl(config, path) {
  if (/^https?:\/\//i.test(path)) return path;
  const value = String(path || '');
  const normalized = value.startsWith('/storage/v1/') ? value : '/storage/v1' + (value.startsWith('/') ? value : '/' + value);
  return new URL(normalized, config.supabaseUrl).toString();
}

function mediaPath(kind, id) {
  return (kind === 'voice' ? 'voice/' : 'images/') + id;
}

async function getStateRow(config) {
  const response = await supabaseRequest(config,
    '/rest/v1/' + TABLE + '?select=revision,state&singleton=eq.pilot', { method: 'GET' });
  const rows = await response.json();
  return rows[0] || null;
}

async function createInitialRow(config) {
  const state = initialStagingState();
  await supabaseRequest(config, '/rest/v1/' + TABLE + '?on_conflict=singleton', {
    method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
    body: JSON.stringify({ singleton: 'pilot', revision: state.revision, state }),
  });
}

async function ensureRow(config) {
  let row = await getStateRow(config);
  if (!row) {
    await createInitialRow(config);
    row = await getStateRow(config);
  }
  if (!row) throw new Error('Supabase staging state row could not be initialized.');
  return row;
}

async function compareAndSwap(config, row, state) {
  const response = await supabaseRequest(config,
    '/rest/v1/' + TABLE + '?singleton=eq.pilot&revision=eq.' + encodeURIComponent(String(row.revision)), {
      method: 'PATCH', headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ revision: state.revision, state, updated_at: new Date().toISOString() }),
    });
  const rows = await response.json();
  return rows[0] || null;
}

function normalizeStoredState(state, now = Date.now()) {
  const hasSafetyState = state.profiles && state.readPositions && state.ruleAcceptances && state.blocks &&
    Array.isArray(state.reports) && Array.isArray(state.appeals) && state.restrictedUsers;
  let next = hasSafetyState ? state : { ...state, profiles: state.profiles || {}, readPositions: state.readPositions || {},
    ruleAcceptances: state.ruleAcceptances || {}, blocks: state.blocks || {}, reports: state.reports || [], appeals: state.appeals || [],
    restrictedUsers: state.restrictedUsers || {} };
  next = migrateLegacyBoundaryTopic(next);
  next = ensureHotGistConversation(next, now);
  next = ensureActiveMapDemoConversations(next, now);
  return advanceState(next, now);
}

async function readCurrentState(config) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const row = await ensureRow(config);
    const next = normalizeStoredState(row.state);
    if (next === row.state) return row.state;
    const candidate = { ...next, revision: Math.max(Number(row.revision) + 1, Number(next.revision) || 0) };
    const saved = await compareAndSwap(config, row, candidate);
    if (saved) return saved.state;
  }
  throw new Error('Staging state changed repeatedly. Try again.');
}

async function updateState(config, action, moderatorId = null) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const row = await ensureRow(config);
    const current = normalizeStoredState(row.state);
    const next = applyAction(current, action, Date.now(), { moderatorId });
    if (next === current) return current;
    const candidate = { ...next, revision: Math.max(Number(row.revision) + 1, Number(next.revision) || 0) };
    const saved = await compareAndSwap(config, row, candidate);
    if (saved) return saved.state;
  }
  throw new Error('Staging state changed repeatedly. Try again.');
}

async function signedUpload(config, kind, extension) {
  const allowed = kind === 'voice' ? VOICE_TYPES : IMAGE_TYPES;
  if (!Object.hasOwn(allowed, extension)) throw new Error('Unsupported ' + kind + ' format.');
  const id = randomUUID() + '.' + extension;
  const response = await supabaseRequest(config,
    '/storage/v1/object/upload/sign/' + BUCKET + '/' + encodePath(mediaPath(kind, id)), {
      method: 'POST', body: '{}',
    });
  const result = await response.json();
  if (!result.url) throw new Error('Supabase did not return a signed upload URL.');
  return { id, uploadUrl: storageUrl(config, result.url), mimeType: allowed[extension] };
}

async function signedDownload(config, kind, id) {
  const valid = kind === 'voice' ? isVoiceId(id) : isImageId(id);
  if (!valid) return null;
  try {
    const response = await supabaseRequest(config,
      '/storage/v1/object/sign/' + BUCKET + '/' + encodePath(mediaPath(kind, id)), {
        method: 'POST', body: JSON.stringify({ expiresIn: 3600 }),
      });
    const result = await response.json();
    const path = result.signedURL || result.signedUrl;
    if (!path) throw new Error('Supabase did not return a signed download URL.');
    return storageUrl(config, path);
  } catch (error) {
    if (error.status === 400 || error.status === 404) return null;
    throw error;
  }
}

function authorized(request, expectedToken) {
  const supplied = /^Bearer (.+)$/.exec(request.headers.get('authorization') || '')?.[1] || '';
  const expected = Buffer.from(expectedToken);
  const actual = Buffer.from(supplied);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function moderatorForRequest(request, config) {
  const staffId = String(request.headers.get('x-komment-staff-id') || '').trim();
  const suppliedToken = String(request.headers.get('x-komment-staff-token') || '');
  const expectedToken = config.moderatorTokens[staffId];
  if (!expectedToken || !suppliedToken) return null;
  const expected = Buffer.from(expectedToken);
  const supplied = Buffer.from(suppliedToken);
  return expected.length === supplied.length && timingSafeEqual(expected, supplied) ? staffId : null;
}

async function removeOrphanedConversationMedia(config, before, after) {
  const beforeIds = new Set();
  const afterIds = new Set();
  for (const profile of Object.values(before.profiles || {})) if (profile.photoId) beforeIds.add('images/' + profile.photoId);
  for (const profile of Object.values(after.profiles || {})) if (profile.photoId) afterIds.add('images/' + profile.photoId);
  for (const topic of before.topics || []) for (const message of topic.messages || []) {
    if (message.imageId) beforeIds.add('images/' + message.imageId);
    if (message.uri?.startsWith('/voice/')) beforeIds.add('voice/' + message.uri.slice('/voice/'.length));
  }
  for (const topic of after.topics || []) for (const message of topic.messages || []) {
    if (message.imageId) afterIds.add('images/' + message.imageId);
    if (message.uri?.startsWith('/voice/')) afterIds.add('voice/' + message.uri.slice('/voice/'.length));
  }
  const orphaned = [...beforeIds].filter(id => !afterIds.has(id));
  if (!orphaned.length) return;
  await supabaseRequest(config, '/storage/v1/object/' + BUCKET, {
    method: 'DELETE', body: JSON.stringify({ prefixes: orphaned }),
  });
}

async function handle(request, params = {}) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Range, X-Komment-Staff-Id, X-Komment-Staff-Token',
    'Access-Control-Expose-Headers': 'Accept-Ranges, Content-Length, Content-Range',
    'Access-Control-Max-Age': '600',
  };
  if (request.method === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  const url = new URL(request.url);
  const route = url.pathname;
  const protectedRoute = route === '/state' || route === '/actions' || route === '/media-upload';
  try {
    const config = getConfig();
    if (protectedRoute && !authorized(request, config.syncToken)) return json(401, { error: 'Demo sync access denied.' }, headers);
    const moderatorId = moderatorForRequest(request, config);
    if (route === '/state' && request.method === 'GET') {
      const state = await readCurrentState(config);
      return json(200, stateForActor(state, url.searchParams.get('actor') || 'guest', {
        moderatorId, allowDemoModerator: config.moderationMode !== 'secure',
      }), headers);
    }
    if (route === '/actions' && request.method === 'POST') {
      const contentLength = Number(request.headers.get('content-length') || 0);
      if (contentLength > MAX_ACTION_BYTES) return json(413, { error: 'Request is too large.' }, headers);
      const raw = await request.text();
      if (Buffer.byteLength(raw) > MAX_ACTION_BYTES) return json(413, { error: 'Request is too large.' }, headers);
      let action;
      try { action = JSON.parse(raw); } catch { return json(400, { error: 'Invalid request.' }, headers); }
      const moderationAction = ['resolveReport', 'resolveAppeal'].includes(action.type);
      if (moderationAction && config.moderationMode === 'secure' && !moderatorId)
        return json(403, { error: 'Authorized staff access is required for moderation actions.' }, headers);
      const safeAction = { ...action };
      delete safeAction.moderatorId;
      const before = await readCurrentState(config);
      if (safeAction.type === 'send' && safeAction.data?.voiceId) {
        if (!isVoiceId(safeAction.data.voiceId)) throw new Error('Voice note not found.');
        if (!await signedDownload(config, 'voice', safeAction.data.voiceId)) throw new Error('Voice note not found.');
      }
      if (safeAction.type === 'send' && safeAction.data?.imageId) {
        if (!isImageId(safeAction.data.imageId)) throw new Error('Image not found.');
        if (!await signedDownload(config, 'image', safeAction.data.imageId)) throw new Error('Image not found.');
      }
      if (safeAction.type === 'profileUpdate' && safeAction.data?.photoId) {
        if (!isImageId(safeAction.data.photoId)) throw new Error('Profile image not found.');
        if (!await signedDownload(config, 'image', safeAction.data.photoId)) throw new Error('Profile image not found.');
      }
      const state = await updateState(config, safeAction, moderationAction ? moderatorId : null);
      try { await removeOrphanedConversationMedia(config, before, state); } catch { /* successful state writes remain valid if cleanup is delayed */ }
      return json(200, stateForActor(state, safeAction.actor, {
        moderatorId, allowDemoModerator: config.moderationMode !== 'secure',
      }), headers);
    }
    if (route === '/media-upload' && request.method === 'POST') {
      const raw = await request.text();
      if (Buffer.byteLength(raw) > 2048) return json(413, { error: 'Request is too large.' }, headers);
      let body;
      try { body = JSON.parse(raw); } catch { return json(400, { error: 'Invalid request.' }, headers); }
      if (!['image', 'voice'].includes(body.kind)) return json(400, { error: 'Unsupported media type.' }, headers);
      const ticket = await signedUpload(config, body.kind, String(body.extension || '').toLowerCase());
      return json(200, { ...(body.kind === 'voice' ? { voiceId: ticket.id } : { imageId: ticket.id }),
        uploadUrl: ticket.uploadUrl, mimeType: ticket.mimeType }, headers);
    }
    if (params.route && ['GET', 'HEAD'].includes(request.method)) {
      const kind = params.route.startsWith('/voice') ? 'voice' : 'image';
      const signedUrl = await signedDownload(config, kind, params.id);
      if (!signedUrl) return json(404, { error: 'Media not found.' }, headers);
      return { statusCode: 302, headers: { ...headers, Location: signedUrl, 'Cache-Control': 'private, no-store' }, body: '' };
    }
    return json(404, { error: 'Not found.' }, headers);
  } catch (error) {
    const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? 400 : 500;
    return json(status, { error: error.message || 'Staging API is unavailable.' }, headers);
  }
}

module.exports = { handle, initialStagingState, getConfig };
