import { randomId } from './syncIds';

const KEY = 'komment-demo-cache';

export function loadSyncStore() {
  const empty = { guestId: 'guest-' + randomId(), snapshot: null, snapshotActor: null, outbox: [] };
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(KEY) || 'null');
    if (!saved || typeof saved !== 'object') return empty;
    return { guestId: saved.guestId || empty.guestId, snapshot: saved.snapshot || null,
      snapshotActor: saved.snapshotActor || null, outbox: Array.isArray(saved.outbox) ? saved.outbox : [] };
  } catch { return empty; }
}

export function saveSyncStore(store) {
  globalThis.localStorage?.setItem(KEY, JSON.stringify(store));
}
