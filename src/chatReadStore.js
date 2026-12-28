import { File, Paths } from 'expo-file-system';

const file = () => new File(Paths.document, 'komment-chat-read-positions.json');

export function loadChatReadPositions() {
  try {
    const saved = file();
    if (!saved.exists) return {};
    const positions = JSON.parse(saved.textSync());
    return positions && typeof positions === 'object' && !Array.isArray(positions) ? positions : {};
  } catch { return {}; }
}

export function saveChatReadPositions(positions) {
  const saved = file();
  if (!saved.exists) saved.create();
  saved.write(JSON.stringify(positions));
}
