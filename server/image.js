const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { MAX_IMAGE_BYTES, IMAGE_TYPES, isImageId, imageTypeFromId } = require('../src/imageFormats');

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function handleImage(req, res, directory) {
  let url;
  try { url = new URL(req.url || '/', 'http://komment.local'); } catch { return false; }
  if (url.pathname === '/images' && req.method === 'POST') {
    const extension = String(url.searchParams.get('extension') || '').toLowerCase();
    if (!Object.hasOwn(IMAGE_TYPES, extension)) { json(res, 400, { error: 'Unsupported image format.' }); return true; }
    if (Number(req.headers['content-length']) > MAX_IMAGE_BYTES) { json(res, 413, { error: 'Images must be under 8 MB.' }); req.destroy(); return true; }
    const chunks = [];
    let length = 0;
    req.on('data', chunk => {
      length += chunk.length;
      if (length > MAX_IMAGE_BYTES) { json(res, 413, { error: 'Images must be under 8 MB.' }); req.destroy(); }
      else chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        if (!length) throw new Error('Image is empty.');
        const imageId = randomUUID() + '.' + extension;
        fs.mkdirSync(directory, { recursive: true });
        fs.writeFileSync(path.join(directory, imageId), Buffer.concat(chunks));
        json(res, 200, { imageId, mimeType: IMAGE_TYPES[extension] });
      } catch (error) { json(res, 400, { error: error.message || 'Could not save image.' }); }
    });
    return true;
  }
  const id = url.pathname.startsWith('/images/') ? url.pathname.slice('/images/'.length) : null;
  const type = imageTypeFromId(id);
  if (!id || !isImageId(id) || !type || !['GET', 'HEAD'].includes(req.method)) return false;
  const file = path.join(directory, id);
  if (!fs.existsSync(file)) { json(res, 404, { error: 'Image not found.' }); return true; }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': fs.statSync(file).size, 'Cache-Control': 'public, max-age=86400' });
  if (req.method === 'HEAD') res.end();
  else fs.createReadStream(file).pipe(res);
  return true;
}

module.exports = { handleImage };
