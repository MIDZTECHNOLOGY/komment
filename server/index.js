const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { initialState, advanceState, applyAction } = require('../src/onlineState');
const { isVoiceId } = require('../src/voiceFormats');
const { isImageId } = require('../src/imageFormats');
const { handleVoice } = require('./voice');
const { handleImage } = require('./image');

function createSyncServer({ dataFile = path.join(__dirname, 'data', 'state.json') } = {}) {
  const dataDirectory = path.dirname(dataFile);
  const voiceDirectory = path.join(dataDirectory, 'voice');
  const imageDirectory = path.join(dataDirectory, 'images');
  const offlineFlag = path.join(dataDirectory, '.demo-offline');
  let state = fs.existsSync(dataFile) ? JSON.parse(fs.readFileSync(dataFile, 'utf8')) : initialState();
  function save(next) {
    if (next === state) return;
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    const temporary = dataFile + '.tmp';
    fs.writeFileSync(temporary, JSON.stringify(next));
    fs.renameSync(temporary, dataFile);
    state = next;
  }
  function reply(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  }
  return http.createServer((req, res) => {
    if (fs.existsSync(offlineFlag)) { req.socket.destroy(); return; }
    if (handleVoice(req, res, voiceDirectory)) return;
    if (handleImage(req, res, imageDirectory)) return;
    if (req.method === 'GET' && req.url === '/state') {
      try { save(advanceState(state, Date.now())); reply(res, 200, state); }
      catch { reply(res, 500, { error: 'Could not save the demo state.' }); }
      return;
    }
    if (req.method !== 'POST' || req.url !== '/actions') {
      reply(res, 404, { error: 'Not found.' }); return;
    }
    let body = '';
    req.setEncoding('utf8');
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 16384) req.destroy();
    });
    req.on('end', () => {
      let action;
      try { action = JSON.parse(body); }
      catch { reply(res, 400, { error: 'Invalid request.' }); return; }
      try {
        save(advanceState(state, Date.now()));
        if (action.type === 'send' && action.data?.voiceId &&
          (!isVoiceId(action.data.voiceId) || !fs.existsSync(path.join(voiceDirectory, action.data.voiceId))))
          throw new Error('Voice note not found.');
        if (action.type === 'send' && action.data?.imageId &&
          (!isImageId(action.data.imageId) || !fs.existsSync(path.join(imageDirectory, action.data.imageId))))
          throw new Error('Image not found.');
        save(applyAction(state, action));
        reply(res, 200, state);
      } catch (error) {
        reply(res, 400, { error: error.message || 'Could not update the conversation.' });
      }
    });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3001);
  createSyncServer().listen(port, '0.0.0.0', () => console.log('komment demo sync listening on port ' + port));
}
module.exports = { createSyncServer };
