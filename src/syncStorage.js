import { File, Paths } from 'expo-file-system';
import { randomId } from './syncIds';

const file = () => new File(Paths.document, 'komment-demo-cache.json');
export function loadSyncStore() {
  const empty = { guestId: 'guest-' + randomId(), snapshot: null, snapshotActor: null, outbox: [] };
  try {
    const f = file();
    if (!f.exists) return empty;
    const saved = JSON.parse(f.textSync());
    return { guestId: saved.guestId || empty.guestId, snapshot: saved.snapshot || null, snapshotActor: saved.snapshotActor || null,
      outbox: Array.isArray(saved.outbox) ? saved.outbox : [] };
  } catch { return empty; }
}
export function saveSyncStore(store) {
  const f = file();
  if (!f.exists) f.create();
  f.write(JSON.stringify(store));
}
