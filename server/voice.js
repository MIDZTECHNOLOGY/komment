const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { MAX_VOICE_BYTES, VOICE_TYPES, isVoiceId } = require('../src/voiceFormats');

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

function handleVoice(req, res, directory) {
  const upload = /^\/voice\?extension=([a-z0-9]+)$/.exec(req.url || '');
  if (upload && req.method === 'POST') {
    const extension = upload[1];
    if (!Object.hasOwn(VOICE_TYPES, extension)) { json(res, 400, { error: 'Unsupported voice format.' }); return true; }
    if (Number(req.headers['content-length']) > MAX_VOICE_BYTES) { json(res, 413, { error: 'Voice notes must be under 5 MB.' }); req.destroy(); return true; }
    const chunks = [];
    let length = 0;
    req.on('data', chunk => {
      length += chunk.length;
      if (length > MAX_VOICE_BYTES) { json(res, 413, { error: 'Voice notes must be under 5 MB.' }); req.destroy(); }
      else chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        if (!length) throw new Error('Voice note is empty.');
        const bytes = Buffer.concat(chunks);
        const voiceId = randomUUID() + '.' + extension;
        fs.mkdirSync(directory, { recursive: true });
        fs.writeFileSync(path.join(directory, voiceId), bytes);
        json(res, 200, { voiceId });
      } catch (error) { json(res, 400, { error: error.message || 'Could not save voice note.' }); }
    });
    return true;
  }
  const id = req.url?.startsWith('/voice/') ? req.url.slice('/voice/'.length) : null;
  if (!id || !isVoiceId(id) || !['GET', 'HEAD'].includes(req.method)) return false;
  const file = path.join(directory, id);
  if (!fs.existsSync(file)) { json(res, 404, { error: 'Voice note not found.' }); return true; }
  const size = fs.statSync(file).size;
  const headers = { 'Content-Type': VOICE_TYPES[id.split('.').pop()], 'Accept-Ranges': 'bytes' };
  let start = 0, end = size - 1, status = 200;
  if (req.headers.range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (!match || (!match[1] && !match[2])) {
      res.writeHead(416, { 'Content-Range': 'bytes */' + size }); res.end(); return true;
    }
    if (!match[1]) start = Math.max(0, size - Number(match[2]));
    else { start = Number(match[1]); if (match[2]) end = Math.min(end, Number(match[2])); }
    if (start > end || start >= size) {
      res.writeHead(416, { 'Content-Range': 'bytes */' + size }); res.end(); return true;
    }
    status = 206;
    headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + size;
  }
  headers['Content-Length'] = end - start + 1;
  res.writeHead(status, headers);
  if (req.method === 'HEAD') res.end();
  else fs.createReadStream(file, { start, end }).pipe(res);
  return true;
}
module.exports = { handleVoice };
