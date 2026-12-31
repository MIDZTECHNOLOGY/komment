const KEY = 'komment-account';

export function loadAccountId() {
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(KEY) || 'null');
    return typeof saved?.personId === 'string' ? saved.personId : null;
  } catch { return null; }
}

export function saveAccountId(personId) {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify({ personId: typeof personId === 'string' ? personId : null }));
    return true;
  } catch { return false; }
}
