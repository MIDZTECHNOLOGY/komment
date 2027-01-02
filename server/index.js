const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { timingSafeEqual } = require('node:crypto');
const { initialState, advanceState, applyAction, RULES_VERSION, DEMO_MODERATORS } = require('../src/onlineState');
const { seed } = require('../src/model');
const { isVoiceId } = require('../src/voiceFormats');
const { isImageId } = require('../src/imageFormats');
const { handleVoice } = require('./voice');
const { handleImage } = require('./image');

function createSyncServer({ dataFile = path.join(__dirname, 'data', 'state.json'), token = process.env.KOMMENT_SYNC_TOKEN || '' } = {}) {
  const dataDirectory = path.dirname(dataFile);
  const voiceDirectory = path.join(dataDirectory, 'voice');
  const imageDirectory = path.join(dataDirectory, 'images');
  const offlineFlag = path.join(dataDirectory, '.demo-offline');
  const hasPersistedState = fs.existsSync(dataFile);
  const loadedState = hasPersistedState ? JSON.parse(fs.readFileSync(dataFile, 'utf8')) : null;
  let state = loadedState || initialState();
  state = { ...state, profiles: state.profiles || {}, readPositions: state.readPositions || {},
    ruleAcceptances: state.ruleAcceptances || {}, blocks: state.blocks || {}, reports: state.reports || [], appeals: state.appeals || [],
    restrictedUsers: state.restrictedUsers || {} };
  // Rename the persisted boundary test without dropping any saved messages or membership.
  state = migrateLegacyBoundaryTopic(state);
  state = ensureHotGistConversation(state);
  state = ensureActiveMapDemoConversations(state);
  if (hasPersistedState && state !== loadedState) {
    fs.mkdirSync(dataDirectory, { recursive: true });
    const temporary = dataFile + '.tmp';
    fs.writeFileSync(temporary, JSON.stringify(state));
    fs.renameSync(temporary, dataFile);
  }
  function save(next) {
    if (next === state) return;
    purgeRemovedConversationMedia(state, next, voiceDirectory, imageDirectory);
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    const temporary = dataFile + '.tmp';
    fs.writeFileSync(temporary, JSON.stringify(next));
    fs.renameSync(temporary, dataFile);
    state = next;
  }
  function reply(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  }
  return http.createServer((req, res) => {
    // Local web preview and Expo Go run on different origins but share this one demo service.
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '600');
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
    if (fs.existsSync(offlineFlag)) { req.socket.destroy(); return; }
    const requestUrl = new URL(req.url, 'http://localhost');
    const protectedRequest = requestUrl.pathname === '/state' || requestUrl.pathname === '/actions' ||
      (req.method === 'POST' && ['/voice', '/images'].includes(requestUrl.pathname));
    if (token && protectedRequest) {
      const supplied = /^Bearer (.+)$/.exec(req.headers.authorization || '')?.[1] || '';
      const expectedBytes = Buffer.from(token);
      const suppliedBytes = Buffer.from(supplied);
      if (suppliedBytes.length !== expectedBytes.length || !timingSafeEqual(suppliedBytes, expectedBytes)) {
        reply(res, 401, { error: 'Demo sync access denied.' }); return;
      }
    }
    if (handleVoice(req, res, voiceDirectory)) return;
    if (handleImage(req, res, imageDirectory)) return;
    if (req.method === 'GET' && requestUrl.pathname === '/state') {
      try { save(advanceState(state, Date.now())); reply(res, 200, stateForActor(state, requestUrl.searchParams.get('actor') || 'guest')); }
      catch { reply(res, 500, { error: 'Could not save the demo state.' }); }
      return;
    }
    if (req.method !== 'POST' || req.url !== '/actions') {
      reply(res, 404, { error: 'Not found.' }); return;
    }
    let body = '';
    if (Number(req.headers['content-length']) > 16384) {
      reply(res, 413, { error: 'Request is too large.' });
      req.destroy(); return;
    }
    let length = 0;
    req.setEncoding('utf8');
    req.on('data', chunk => {
      length += Buffer.byteLength(chunk);
      if (length > 16384) {
        reply(res, 413, { error: 'Request is too large.' });
        req.destroy(); return;
      }
      body += chunk;
    });
    req.on('end', () => {
      let action;
      try { action = JSON.parse(body); }
      catch { reply(res, 400, { error: 'Invalid request.' }); return; }
      try {
        save(advanceState(state, Date.now()));
        if (action.type === 'send' && action.data?.voiceId &&
          (!isVoiceId(action.data.voiceId) || !fs.existsSync(path.join(voiceDirectory, action.data.voiceId))))
          throw new Error('Voice note not found.');
        if (action.type === 'send' && action.data?.imageId &&
          (!isImageId(action.data.imageId) || !fs.existsSync(path.join(imageDirectory, action.data.imageId))))
          throw new Error('Image not found.');
        if (action.type === 'profileUpdate' && action.data?.photoId &&
          (!isImageId(action.data.photoId) || !fs.existsSync(path.join(imageDirectory, action.data.photoId))))
          throw new Error('Profile image not found.');
        save(applyAction(state, action));
        reply(res, 200, stateForActor(state, action.actor));
      } catch (error) {
        reply(res, 400, { error: error.message || 'Could not update the conversation.' });
      }
    });
  });
}

function stateForActor(state, actor, { moderatorId = null, allowDemoModerator = true } = {}) {
  const visibleProfileIds = new Set([actor]);
  for (const [id, profile] of Object.entries(state.profiles || {}))
    if (profile.visibility === 'public') visibleProfileIds.add(id);
  for (const topic of state.topics) if (topic.kind === 'dm' && topic.dmStatus === 'active' &&
    (topic.requester === actor || topic.recipient === actor)) {
    visibleProfileIds.add(topic.requester);
    visibleProfileIds.add(topic.recipient);
  }
  const profiles = Object.fromEntries([...visibleProfileIds]
    .map(id => [id, state.profiles?.[id] || { visibility: 'private' }]));
  const readPositions = Object.fromEntries(Object.entries(state.readPositions || {}).filter(([key]) => key.startsWith(actor + ':')));
  const isModerator = Boolean(moderatorId) || (allowDemoModerator && DEMO_MODERATORS.includes(actor));
  const reportHistory = (state.reports || []).filter(report => report.reporter === actor);
  const appealHistory = (state.appeals || []).filter(appeal => appeal.actor === actor);
  const { reports, appeals, blocks, ruleAcceptances, restrictedUsers, ...publicState } = state;
  return { ...publicState, profiles, readPositions, rulesVersion: RULES_VERSION,
    rulesAccepted: ruleAcceptances?.[actor]?.version === RULES_VERSION,
    blockedUsers: blocks?.[actor] || [], reportHistory, appealHistory, isModerator,
    ...(moderatorId ? { moderatorId } : {}),
    moderationQueue: isModerator ? [
      ...(reports || []).map(report => ({ ...report, queueType: 'report' })),
      ...(appeals || []).map(appeal => ({ ...appeal, queueType: 'appeal' })),
    ] : [],
    accountRestricted: Boolean(restrictedUsers?.[actor]),
    capabilities: { replyTo: true, mentions: true, reactions: true }, topics: state.topics.filter(topic => {
      if (topic.kind !== 'dm') return true;
      const isParticipant = topic.requester === actor || topic.recipient === actor || topic.members?.includes(actor);
      if (!isParticipant) return false;
      const peer = topic.requester === actor ? topic.recipient : topic.requester;
      return !blocks?.[actor]?.includes(peer) && !blocks?.[peer]?.includes(actor);
    }) };
}

function purgeRemovedConversationMedia(previous, next, voiceDirectory, imageDirectory) {
  const mediaReferences = state => {
    const refs = new Set();
    for (const profile of Object.values(state.profiles || {})) if (profile.photoId) refs.add('images/' + profile.photoId);
    for (const topic of state.topics || []) for (const message of topic.messages || []) {
      if (message.uri?.startsWith('/voice/')) refs.add('voice/' + message.uri.slice('/voice/'.length));
      if (message.imageId) refs.add('images/' + message.imageId);
    }
    return refs;
  };
  const retained = mediaReferences(next);
  for (const reference of mediaReferences(previous)) {
    if (retained.has(reference)) continue;
    const [kind, id] = reference.split('/');
    if (kind === 'voice' && isVoiceId(id)) fs.rmSync(path.join(voiceDirectory, id), { force: true });
    if (kind === 'images' && isImageId(id)) fs.rmSync(path.join(imageDirectory, id), { force: true });
  }
}

function migrateLegacyBoundaryTopic(state) {
  let changed = false;
  const topics = state.topics.map(topic => {
    if (topic.title !== '10 m boundary test') return topic;
    changed = true;
    return {
      ...topic,
      title: '1 km internet boundary test',
      messages: (topic.messages || []).map(message => message.text && /10\s*m/i.test(message.text)
        ? { ...message, text: message.text
          .replace(/outside\s+10\s*m/i, 'outside 1 km')
          .replace(/ask Account A to add Account B/i, 'ask Account A to approve or decline the join request') }
        : message),
    };
  });
  return changed ? { ...state, topics } : state;
}

function ensureHotGistConversation(state, now = Date.now()) {
  if (state.topics.some(topic => topic.id === 'hot-gist')) return state;
  const demo = seed(now).find(topic => topic.id === 'hot-gist');
  if (!demo) return state;
  return { ...state, revision: (state.revision || 0) + 1, topics: [...state.topics, demo] };
}

function ensureActiveMapDemoConversations(state, now = Date.now()) {
  const live = topic => !topic.closed && (topic.expiresAt > now || (topic.ballot && topic.ballot.endsAt > now));
  const topics = [...state.topics];
  let changed = false;
  for (const template of seed(now).filter(topic => ['library', 'campus', 'sports', 'tech'].includes(topic.id))) {
    if (topics.some(topic => topic.id === template.id && live(topic))) continue;
    const id = 'map-demo-' + template.id;
    if (topics.some(topic => topic.id === id)) continue;
    const point = template.id === 'campus'
      ? { latitude: template.point.latitude - .0007, longitude: template.point.longitude + .0014 }
      : template.point;
    topics.push({ ...template, id, placeId: id, point, updatedAt: now, expiresAt: now + 24 * 60 * 60 * 1000,
      messages: template.messages.map((message, index) => ({ ...message, id: id + '-m' + index })) });
    changed = true;
  }
  return changed ? { ...state, revision: (state.revision || 0) + 1, topics } : state;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3001);
  createSyncServer().listen(port, '0.0.0.0', () => console.log('komment demo sync listening on port ' + port));
}
module.exports = { createSyncServer, migrateLegacyBoundaryTopic, ensureHotGistConversation,
  ensureActiveMapDemoConversations, purgeRemovedConversationMedia, stateForActor };
