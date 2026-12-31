const KEY = 'komment-profiles-v1';

export function loadProfiles() {
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(KEY) || '{}');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch { return {}; }
}

export function saveProfiles(profiles) {
  try { globalThis.localStorage?.setItem(KEY, JSON.stringify(profiles)); } catch {}
}
