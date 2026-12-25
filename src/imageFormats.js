const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const IMAGE_TYPES = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
};
function imageExtension(uri, mimeType) {
  const match = String(uri || '').toLowerCase().split(/[?#]/)[0].match(/\.([a-z0-9]+)$/);
  if (match && IMAGE_TYPES[match[1]]) return match[1];
  const type = String(mimeType || '').toLowerCase();
  return Object.keys(IMAGE_TYPES).find(extension => IMAGE_TYPES[extension] === type) || null;
}
function isImageId(id) {
  return typeof id === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp|gif)$/.test(id);
}
function imageTypeFromId(id) {
  return isImageId(id) ? IMAGE_TYPES[id.split('.').pop()] : null;
}
module.exports = { MAX_IMAGE_BYTES, IMAGE_TYPES, imageExtension, isImageId, imageTypeFromId };
