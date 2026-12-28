import { useCallback, useEffect, useRef, useState } from 'react';
import Constants from 'expo-constants';
import { File, UploadType } from 'expo-file-system';
import formats from './voiceFormats';
import imageFormats from './imageFormats';
import queue from './outbox';
import { loadSyncStore, saveSyncStore } from './syncStorage';

const { MAX_VOICE_BYTES, VOICE_TYPES, voiceExtension } = formats;
const { MAX_IMAGE_BYTES, IMAGE_TYPES, imageExtension } = imageFormats;
const { isQueuedText, enqueue, removeQueued, markQueued } = queue;
const override = process.env.EXPO_PUBLIC_KOMMENT_API_URL?.replace(/\/+$/, '');
export const syncEnabled = !!override || process.env.EXPO_PUBLIC_KOMMENT_SYNC === '1';
const host = (Constants.expoConfig?.hostUri || Constants.expoGoConfig?.debuggerHost)?.split(':')[0];
const base = override || (host ? 'http://' + host + ':' + (process.env.EXPO_PUBLIC_KOMMENT_API_PORT || '3001') : '');
const emptyStore = { guestId: 'guest', snapshot: null, snapshotActor: null, outbox: [] };

async function request(path, action) {
  if (!base) throw new Error('Set the komment API URL in your Expo environment.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    let response;
    try {
      response = await fetch(base + path, {
        method: action ? 'POST' : 'GET',
        headers: action ? { 'Content-Type': 'application/json' } : undefined,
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

export function useOnlineSync(onSnapshot, personId) {
  const [initial] = useState(() => syncEnabled ? loadSyncStore() : emptyStore);
  const store = useRef(initial);
  const [outbox, setOutbox] = useState(initial.outbox);
  const [status, setStatus] = useState(syncEnabled ? 'connecting' : 'local');
  const connection = useRef(status);
  const revision = useRef(-1);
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
    callback.current({ ...snapshot, topics: snapshot.topics.map(topic => ({ ...topic,
      messages: topic.messages.map(message => message.uri?.startsWith('/voice/')
        ? { ...message, uri: base + message.uri }
        : message.imageId ? { ...message, imageUri: base + '/images/' + message.imageId } : message),
    })) });
  }, []);
  const accept = useCallback((snapshot, snapshotActor = actor.current) => {
    if (snapshotActor !== actor.current) return;
    if (snapshot.revision > revision.current) {
      revision.current = snapshot.revision;
      save({ ...store.current, snapshot, snapshotActor });
      publish(snapshot);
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
      publish(store.current.snapshot);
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
      const extension = voiceExtension(uri);
      if (!extension) throw new Error('This recording format is unavailable.');
      const file = new File(uri);
      if (!file.size || file.size > MAX_VOICE_BYTES) throw new Error('Voice notes must be under 5 MB.');
      const result = await file.upload(base + '/voice?extension=' + extension, {
        httpMethod: 'POST', uploadType: UploadType.BINARY_CONTENT, mimeType: VOICE_TYPES[extension],
      });
      const body = JSON.parse(result.body);
      if (result.status < 200 || result.status >= 300) throw new Error(body.error || 'Voice upload failed.');
      return { ok: true, voiceId: body.voiceId };
    } catch (error) { return { ok: false, error: error.message || 'Voice upload failed.' }; }
  }, []);
  const uploadImage = useCallback(async (uri, mimeType) => {
    try {
      if (!base) throw new Error('Set the demo service URL first.');
      const extension = imageExtension(uri, mimeType);
      if (!extension) throw new Error('Choose a supported image (JPG, PNG, WebP or GIF).');
      const file = new File(uri);
      if (!file.size || file.size > MAX_IMAGE_BYTES) throw new Error('Images must be under 8 MB.');
      const result = await file.upload(base + '/images?extension=' + extension, {
        httpMethod: 'POST', uploadType: UploadType.BINARY_CONTENT, mimeType: IMAGE_TYPES[extension],
      });
      if (result.status === 404) throw new Error('Restart the Komment demo sync service to enable image uploads, then try again.');
      let body;
      try { body = JSON.parse(result.body); } catch { body = {}; }
      if (result.status < 200 || result.status >= 300) throw new Error(body.error || 'Image upload failed.');
      return { ok: true, imageId: body.imageId, mimeType: body.mimeType };
    } catch (error) { return { ok: false, error: error.message || 'Image upload failed.' }; }
  }, []);
  return { status, send, uploadVoice, uploadImage, outbox, guestId: initial.guestId, removePendingMessage };
}
