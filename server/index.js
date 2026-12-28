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
  // Rename the persisted boundary test without dropping any saved messages or membership.
  state = migrateLegacyBoundaryTopic(state);
  function save(next) {
    if (next === state) return;
    purgeRemovedConversationMedia(state, next, voiceDirectory, imageDirectory);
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
    const requestUrl = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && requestUrl.pathname === '/state') {
      try { save(advanceState(state, Date.now())); reply(res, 200, stateForActor(state, requestUrl.searchParams.get('actor') || 'guest')); }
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
        reply(res, 200, stateForActor(state, action.actor));
      } catch (error) {
        reply(res, 400, { error: error.message || 'Could not update the conversation.' });
      }
    });
  });
}

function stateForActor(state, actor) {
  return { ...state, topics: state.topics.filter(topic => topic.kind !== 'dm' ||
    topic.requester === actor || topic.recipient === actor || topic.members?.includes(actor)) };
}

function purgeRemovedConversationMedia(previous, next, voiceDirectory, imageDirectory) {
  const nextTopicIds = new Set(next.topics.map(topic => topic.id));
  const retainedVoice = new Set();
  const retainedImages = new Set();
  for (const topic of next.topics) for (const message of topic.messages || []) {
    if (message.uri?.startsWith('/voice/')) retainedVoice.add(message.uri.slice('/voice/'.length));
    if (message.imageId) retainedImages.add(message.imageId);
  }
  for (const topic of previous.topics) {
    if (nextTopicIds.has(topic.id)) continue;
    for (const message of topic.messages || []) {
      const voiceId = message.uri?.startsWith('/voice/') ? message.uri.slice('/voice/'.length) : null;
      if (voiceId && isVoiceId(voiceId) && !retainedVoice.has(voiceId))
        fs.rmSync(path.join(voiceDirectory, voiceId), { force: true });
      const imageId = message.imageId;
      if (imageId && isImageId(imageId) && !retainedImages.has(imageId))
        fs.rmSync(path.join(imageDirectory, imageId), { force: true });
    }
  }
}

function migrateLegacyBoundaryTopic(state) {
  let changed = false;
  const topics = state.topics.map(topic => {
    if (topic.title !== '10 m boundary test') return topic;
    changed = true;
    return {
      ...topic,
      title: '1 km internet boundary test',
      messages: (topic.messages || []).map(message => message.text && /10\s*m/i.test(message.text)
        ? { ...message, text: message.text
          .replace(/outside\s+10\s*m/i, 'outside 1 km')
          .replace(/ask Account A to add Account B/i, 'ask Account A to approve or decline the join request') }
        : message),
    };
  });
  return changed ? { ...state, topics } : state;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3001);
  createSyncServer().listen(port, '0.0.0.0', () => console.log('komment demo sync listening on port ' + port));
}
module.exports = { createSyncServer, migrateLegacyBoundaryTopic, purgeRemovedConversationMedia };
