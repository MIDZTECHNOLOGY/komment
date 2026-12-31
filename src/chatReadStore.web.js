const KEY = 'komment-chat-read-positions';

export function loadChatReadPositions() {
  try {
    const positions = JSON.parse(globalThis.localStorage?.getItem(KEY) || '{}');
    return positions && typeof positions === 'object' && !Array.isArray(positions) ? positions : {};
  } catch { return {}; }
}

export function saveChatReadPositions(positions) {
  try { globalThis.localStorage?.setItem(KEY, JSON.stringify(positions)); } catch {}
}
