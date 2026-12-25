const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createSyncServer } = require('../server');
const { CAMPUS } = require('../src/model');
const { peerRequest, listConversations } = require('../scripts/demo-peer');

test('demo service persists changes across restarts', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'komment-test-'));
  const dataFile = path.join(directory, 'state.json');
  let server;
  async function start() {
    server = createSyncServer({ dataFile });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    return 'http://127.0.0.1:' + server.address().port;
  }
  async function stop() { await new Promise(resolve => server.close(resolve)); }
  try {
    let base = await start();
    const response = await fetch(base + '/actions', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'create', actor: 'a', data: { id: 'persisted', title: 'Campus study', point: CAMPUS } }) });
    assert.equal(response.status, 200);
    const joined = await peerRequest(base, { type: 'join', actor: 'b', topicId: 'persisted', position: CAMPUS });
    assert.equal(listConversations(joined)[0].id, 'persisted');
    await peerRequest(base, { type: 'send', actor: 'b', topicId: 'persisted', data: { id: 'peer-message', text: 'Hello from the terminal' } });
    const sample = Buffer.from('sample file bytes for transport test');
    const upload = await fetch(base + '/voice?extension=m4a', { method: 'POST', body: sample });
    assert.equal(upload.status, 200);
    const { voiceId } = await upload.json();
    await peerRequest(base, { type: 'send', actor: 'b', topicId: 'persisted', data: { id: 'voice-message', voiceId } });
    const range = await fetch(base + '/voice/' + voiceId, { headers: { Range: 'bytes=0-5' } });
    assert.equal(range.status, 206);
    assert.equal(Buffer.from(await range.arrayBuffer()).toString(), 'sample');
    await stop();
    base = await start();
    const state = await (await fetch(base + '/state')).json();
    assert.ok(state.topics.some(t => t.id === 'persisted'));
    assert.equal(state.topics.find(t => t.id === 'persisted').messages[0].text, 'Hello from the terminal');
    assert.equal(state.topics.find(t => t.id === 'persisted').messages[1].uri, '/voice/' + voiceId);
    const saved = await fetch(base + '/voice/' + voiceId);
    assert.deepEqual(Buffer.from(await saved.arrayBuffer()), sample);
    await stop();
    server = null;
  } finally {
    if (server?.listening) await stop();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
