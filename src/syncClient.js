import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { uploadAsset } from './assetUpload';
import formats from './voiceFormats';
import imageFormats from './imageFormats';
import queue from './outbox';
import { loadSyncStore, saveSyncStore } from './syncStorage';

const { MAX_VOICE_BYTES, VOICE_TYPES, voiceExtension } = formats;
const { MAX_IMAGE_BYTES, IMAGE_TYPES, imageExtension } = imageFormats;
const { isQueuedText, enqueue, removeQueued, markQueued } = queue;
const override = process.env.EXPO_PUBLIC_KOMMENT_API_URL?.replace(/\/+$/, '');
const syncToken = process.env.EXPO_PUBLIC_KOMMENT_SYNC_TOKEN;
export const syncEnabled = !!override || process.env.EXPO_PUBLIC_KOMMENT_SYNC === '1';
const host = Platform.OS === 'web' ? globalThis.location?.hostname :
  (Constants.expoConfig?.hostUri || Constants.expoGoConfig?.debuggerHost)?.split(':')[0];
const base = override || (host ? 'http://' + host + ':' + (process.env.EXPO_PUBLIC_KOMMENT_API_PORT || '3001') : '');
const emptyStore = { guestId: 'guest', snapshot: null, snapshotActor: null, outbox: [] };

function sameArray(a = [], b = []) {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

function sameMessage(a, b) {
  if (!a || !b) return false;
  const keys = ['id', 'author', 'text', 'uri', 'imageId', 'imageUri', 'replyTo', 'createdAt', 'pending', 'error'];
  const oldReactions = a.reactions || {};
  const newReactions = b.reactions || {};
  const reactionKeys = Object.keys(oldReactions);
  return keys.every(key => a[key] === b[key]) && sameArray(a.mentionIds || [], b.mentionIds || []) &&
    reactionKeys.length === Object.keys(newReactions).length && reactionKeys.every(actor => oldReactions[actor] === newReactions[actor]);
}

function normalizeSnapshot(snapshot) {
  const profiles = Object.fromEntries(Object.entries(snapshot.profiles || {}).map(([id, profile]) => [id, {
    ...profile,
    ...(profile.photoId ? { photoUri: base + '/images/' + profile.photoId } : {}),
  }]));
  return { ...snapshot, profiles, topics: snapshot.topics.map(topic => ({ ...topic,
    messages: topic.messages.map(message => message.uri?.startsWith('/voice/')
      ? { ...message, uri: base + message.uri }
      : message.imageId ? { ...message, imageUri: base + '/images/' + message.imageId } : message),
  })) };
}

function stabilizeSnapshot(snapshot, previous) {
  const previousTopics = new Map((previous?.topics || []).map(topic => [topic.id, topic]));
  return { ...snapshot, topics: snapshot.topics.map(topic => {
    const old = previousTopics.get(topic.id);
    if (!old) return topic;
    const oldMessages = new Map((old.messages || []).map(message => [message.id, message]));
    const messages = topic.messages.map(message => {
      const oldMessage = oldMessages.get(message.id);
      return sameMessage(oldMessage, message) ? oldMessage : message;
    });
    return { ...topic, members: sameArray(old.members || [], topic.members || []) ? old.members : topic.members, messages };
  }) };
}

async function request(path, action) {
  if (!base) throw new Error('Set the komment API URL in your Expo environment.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    let response;
    const headers = action ? { 'Content-Type': 'application/json' } : {};
    if (syncToken) headers.Authorization = 'Bearer ' + syncToken;
    try {
      response = await fetch(base + path, {
        method: action ? 'POST' : 'GET',
        headers,
        body: action ? JSON.stringify(action) : undefined,
        signal: controller.signal,
      });
    } catch {
      const error = new Error('Cannot reach the demo service.');
      error.offline = true;
      throw error;
    }
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || 'Could not update the conversation.');
    return body;
  } finally { clearTimeout(timeout); }
}

async function createStagingUpload(kind, extension) {
  const response = await fetch(base + '/media-upload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(syncToken ? { Authorization: 'Bearer ' + syncToken } : {}) },
    body: JSON.stringify({ kind, extension }),
  });
  let body;
  try { body = await response.json(); } catch { body = {}; }
  if (!response.ok) throw new Error(body.error || 'Could not prepare the media upload.');
  if (!body.uploadUrl) throw new Error('The staging service did not return an upload URL.');
  return body;
}

export function useOnlineSync(onSnapshot, personId) {
  const [initial] = useState(() => syncEnabled ? loadSyncStore() : emptyStore);
  const store = useRef(initial);
  const [outbox, setOutbox] = useState(initial.outbox);
  const [status, setStatus] = useState(syncEnabled ? 'connecting' : 'local');
  const connection = useRef(status);
  const revision = useRef(-1);
  const capabilities = useRef({});
  const callback = useRef(onSnapshot);
  const initialActor = personId || initial.guestId;
  const actor = useRef(initialActor);
  const observedActor = useRef(initialActor);
  const flushing = useRef(false);
  callback.current = onSnapshot;
  actor.current = personId || initial.guestId;

  const setConnection = useCallback(value => { connection.current = value; setStatus(value); }, []);
  const save = useCallback((next, required = false) => {
    try { saveSyncStore(next); }
    catch { if (required) return false; }
    const previous = store.current;
    store.current = next;
    if (next.outbox !== previous.outbox) setOutbox(next.outbox);
    return true;
  }, []);
  const publish = useCallback(snapshot => {
    callback.current(snapshot);
  }, []);
  const accept = useCallback((snapshot, snapshotActor = actor.current) => {
    if (snapshotActor !== actor.current) return;
    capabilities.current = snapshot.capabilities || {};
    if (snapshot.revision > revision.current) {
      revision.current = snapshot.revision;
      const normalized = normalizeSnapshot(snapshot);
      const stable = stabilizeSnapshot(normalized, store.current.snapshot);
      save({ ...store.current, snapshot: stable, snapshotActor });
      publish(stable);
    }
    setConnection('online');
  }, [publish, save, setConnection]);
  const changeQueue = useCallback(transform => {
    const next = transform(store.current.outbox);
    return save({ ...store.current, outbox: next }, true);
  }, [save]);
  const flush = useCallback(async () => {
    if (flushing.current) return;
    flushing.current = true;
    try {
      for (const item of [...store.current.outbox]) {
        if (!['pending', 'failed'].includes(item.status) || item.action.actor !== actor.current) continue;
        const id = item.action.data.id;
        if ((item.action.data.replyTo && !capabilities.current.replyTo) || (item.action.data.mentionIds?.length && !capabilities.current.mentions)) {
          changeQueue(items => markQueued(items, id, 'failed', 'Restart the Komment sync service to send replies and mentions.'));
          continue;
        }
        try {
          const snapshot = await request('/actions', item.action);
          accept(snapshot, item.action.actor);
          if (!changeQueue(items => removeQueued(items, id))) break;
        } catch (error) {
          if (error.offline) { setConnection('offline'); break; }
          if (!changeQueue(items => markQueued(items, id, 'pending', error.message))) break;
        }
      }
    } finally { flushing.current = false; }
  }, [accept, changeQueue, setConnection]);

  useEffect(() => {
    if (!syncEnabled) return;
    if (store.current.snapshot && store.current.snapshotActor === actor.current) {
      revision.current = store.current.snapshot.revision;
      publish(normalizeSnapshot(store.current.snapshot));
    }
    let stopped = false, timer;
    const poll = async () => {
      try {
        const requestedActor = actor.current;
        const snapshot = await request('/state?actor=' + encodeURIComponent(requestedActor));
        if (stopped) return;
        accept(snapshot, requestedActor);
        await flush();
      } catch {
        if (!stopped) setConnection('offline');
      }
      if (!stopped) timer = setTimeout(poll, 3000);
    };
    poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [accept, flush, publish, setConnection]);
  useEffect(() => {
    const nextActor = personId || initial.guestId;
    if (observedActor.current === nextActor) return;
    observedActor.current = nextActor;
    revision.current = -1;
    save({ ...store.current, snapshot: null, snapshotActor: null });
    callback.current({ revision: -1, topics: [], verified: [] });
    if (syncEnabled) setConnection('connecting');
  }, [personId, initial.guestId, save, setConnection]);
  useEffect(() => {
    if (syncEnabled && status === 'online') flush();
  }, [personId, status, flush]);

  const removePendingMessage = useCallback(id => changeQueue(items => removeQueued(items, id)), [changeQueue]);

  const send = useCallback(async action => {
    const queueText = () => {
      if (!changeQueue(items => enqueue(items, action))) return { ok: false, error: 'Could not save the message on this phone.' };
      return { ok: true, queued: true };
    };
    if (isQueuedText(action) && connection.current !== 'online') return queueText();
    try {
      if (action.type === 'send' && ((action.data?.replyTo && !capabilities.current.replyTo) ||
        (action.data?.mentionIds?.length && !capabilities.current.mentions))) {
        const snapshot = await request('/state?actor=' + encodeURIComponent(action.actor));
        accept(snapshot, action.actor);
        if ((action.data?.replyTo && !snapshot.capabilities?.replyTo) || (action.data?.mentionIds?.length && !snapshot.capabilities?.mentions))
          return { ok: false, error: 'Restart the Komment sync service with Ctrl+C and npm.cmd run dev:sync to send replies and mentions.' };
      }
      if (action.type === 'react' && !capabilities.current.reactions) {
        const snapshot = await request('/state?actor=' + encodeURIComponent(action.actor));
        accept(snapshot, action.actor);
        if (!snapshot.capabilities?.reactions)
          return { ok: false, error: 'Restart the Komment sync service with Ctrl+C and npm.cmd run dev:sync to enable reactions.' };
      }
      const snapshot = await request('/actions', action);
      accept(snapshot, action.actor);
      return { ok: true };
    } catch (error) {
      if (error.offline) {
        setConnection('offline');
        if (isQueuedText(action)) return queueText();
      }
      return { ok: false, error: error.message || 'Could not reach the demo server.' };
    }
  }, [accept, changeQueue, setConnection]);
  const uploadVoice = useCallback(async uri => {
    try {
      if (!base) throw new Error('Set the demo service URL first.');
      // Expo Audio records browser voice notes as WebM blobs, whose object URLs
      // have no filename extension for voiceExtension() to inspect.
      const extension = voiceExtension(uri) || (Platform.OS === 'web' ? 'webm' : null);
      if (!extension) throw new Error('This recording format is unavailable.');
      const staging = !!override;
      const ticket = staging ? await createStagingUpload('voice', extension) : null;
      const result = await uploadAsset(uri, ticket?.uploadUrl || base + '/voice?extension=' + extension, {
        maxBytes: MAX_VOICE_BYTES, mimeType: ticket?.mimeType || VOICE_TYPES[extension], method: staging ? 'PUT' : 'POST',
        headers: staging ? {} : syncToken ? { Authorization: 'Bearer ' + syncToken } : {},
      });
      if (result.size > MAX_VOICE_BYTES) throw new Error('Voice notes must be under 5 MB.');
      const body = ticket || JSON.parse(result.body);
      if (result.status < 200 || result.status >= 300) throw new Error(body.error || 'Voice upload failed.');
      return { ok: true, voiceId: body.voiceId };
    } catch (error) { return { ok: false, error: error.message || 'Voice upload failed.' }; }
  }, []);
  const uploadImage = useCallback(async (uri, mimeType) => {
    try {
      if (!base) throw new Error('Set the demo service URL first.');
      const extension = imageExtension(uri, mimeType);
      if (!extension) throw new Error('Choose a supported image (JPG, PNG, WebP or GIF).');
      const staging = !!override;
      const ticket = staging ? await createStagingUpload('image', extension) : null;
      const result = await uploadAsset(uri, ticket?.uploadUrl || base + '/images?extension=' + extension, {
        maxBytes: MAX_IMAGE_BYTES, mimeType: ticket?.mimeType || IMAGE_TYPES[extension], method: staging ? 'PUT' : 'POST',
        headers: staging ? {} : syncToken ? { Authorization: 'Bearer ' + syncToken } : {},
      });
      if (result.size > MAX_IMAGE_BYTES) throw new Error('Images must be under 8 MB.');
      if (result.status === 404) throw new Error('Restart the Komment demo sync service to enable image uploads, then try again.');
      let body = ticket;
      if (!body) try { body = JSON.parse(result.body); } catch { body = {}; }
      if (result.status < 200 || result.status >= 300) throw new Error(body.error || 'Image upload failed.');
      return { ok: true, imageId: body.imageId, mimeType: body.mimeType };
    } catch (error) { return { ok: false, error: error.message || 'Image upload failed.' }; }
  }, []);
  return { status, send, uploadVoice, uploadImage, outbox, guestId: initial.guestId, removePendingMessage };
}
