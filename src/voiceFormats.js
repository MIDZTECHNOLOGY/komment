const MAX_VOICE_BYTES = 5 * 1024 * 1024;
const VOICE_TYPES = {
  m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav',
  caf: 'audio/x-caf', '3gp': 'audio/3gpp', webm: 'audio/webm', mp3: 'audio/mpeg',
};
function voiceExtension(uri) {
  const match = String(uri).toLowerCase().split(/[?#]/)[0].match(/\.([a-z0-9]+)$/);
  return match && VOICE_TYPES[match[1]] ? match[1] : null;
}
function isVoiceId(id) {
  return typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]+$/.test(id) && !!voiceExtension(id);
}
module.exports = { MAX_VOICE_BYTES, VOICE_TYPES, voiceExtension, isVoiceId };
