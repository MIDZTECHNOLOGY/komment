const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createSyncServer, ensureActiveMapDemoConversations, purgeRemovedConversationMedia } = require('../server');
const { CAMPUS } = require('../src/model');
const { peerRequest, listConversations } = require('../scripts/demo-peer');

async function acceptRules(base, ...actors) {
  const state = await (await fetch(base + '/state?actor=guest')).json();
  for (const actor of actors) await peerRequest(base, {
    type: 'acceptRules', actor, data: { version: state.rulesVersion },
  });
}

test('expired seed conversations get fresh map demo copies without replacing history', () => {
  const now = Date.now();
  const oldTopics = require('../src/model').seed(now - 3 * 24 * 60 * 60 * 1000)
    .map(topic => ({ ...topic, closed: true }));
  const state = { revision: 20, topics: oldTopics };
  const next = ensureActiveMapDemoConversations(state, now);
  assert.equal(next.revision, 21);
  assert.equal(next.topics.filter(topic => topic.id.startsWith('map-demo-')).length, 4);
  assert.ok(next.topics.filter(topic => topic.id.startsWith('map-demo-')).every(topic =>
    !topic.closed && topic.expiresAt > now && topic.id === topic.placeId));
  assert.ok(next.topics.find(topic => topic.id === 'library').closed);
});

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
    await acceptRules(base, 'a', 'b');
    const response = await fetch(base + '/actions', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'create', actor: 'a', position: CAMPUS, data: { id: 'persisted', title: 'Campus study', point: CAMPUS } }) });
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
    const deletion = await peerRequest(base, { type: 'deleteConversation', actor: 'a', topicId: 'persisted' });
    const deletingTopic = deletion.topics.find(t => t.id === 'persisted');
    assert.equal(deletingTopic.deleteRequest.deleteAt - deletingTopic.deleteRequest.requestedAt, 10 * 60 * 1000);
    const ballot = await peerRequest(base, { type: 'startKeepOpenVote', actor: 'b', topicId: 'persisted' });
    assert.equal(ballot.topics.find(t => t.id === 'persisted').ballot.purpose, 'keepConversation');
    await stop();
    server = null;
  } finally {
    if (server?.listening) await stop();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('DM records are returned only to participants and remain locked until accepted', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'komment-dm-test-'));
  const server = createSyncServer({ dataFile: path.join(directory, 'state.json') });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    await acceptRules(base, 'a', 'b');
    await peerRequest(base, { type: 'dmRequest', actor: 'a', data: { id: 'dm-private', recipient: 'b', text: 'Hello from a conversation' } });
    const senderState = await (await fetch(base + '/state?actor=a')).json();
    const recipientState = await (await fetch(base + '/state?actor=b')).json();
    const unrelatedState = await (await fetch(base + '/state?actor=c')).json();
    assert.ok(senderState.topics.some(topic => topic.id === 'dm-private'));
    assert.ok(recipientState.topics.some(topic => topic.id === 'dm-private'));
    assert.equal(unrelatedState.topics.some(topic => topic.id === 'dm-private'), false);
    await assert.rejects(() => peerRequest(base, { type: 'send', actor: 'a', topicId: 'dm-private', data: { text: 'Before accept' } }),
      /recipient must accept/);

    await peerRequest(base, { type: 'resolveDmRequest', actor: 'b', topicId: 'dm-private', data: { accepted: true } });
    await peerRequest(base, { type: 'send', actor: 'a', topicId: 'dm-private', data: { id: 'dm-message', text: 'Private hello' } });
    const acceptedState = await (await fetch(base + '/state?actor=b')).json();
    assert.equal(acceptedState.topics.find(topic => topic.id === 'dm-private').messages.at(-1).text, 'Private hello');
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('profiles are private by default and accepted DM partners can view each other', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'komment-profile-test-'));
  const server = createSyncServer({ dataFile: path.join(directory, 'state.json') });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    await acceptRules(base, 'a', 'b');
    const anonymousState = await (await fetch(base + '/state?actor=c')).json();
    assert.equal(anonymousState.profiles.a, undefined);
    assert.equal(anonymousState.profiles.b, undefined);

    await peerRequest(base, { type: 'profileUpdate', actor: 'a', data: { visibility: 'public' } });
    const publicState = await (await fetch(base + '/state?actor=c')).json();
    assert.equal(publicState.profiles.a.visibility, 'public');
    assert.equal(publicState.profiles.b, undefined);

    await peerRequest(base, { type: 'dmRequest', actor: 'a', data: { id: 'profile-dm', recipient: 'b', text: 'Hello' } });
    const pendingState = await (await fetch(base + '/state?actor=b')).json();
    assert.equal(pendingState.profiles.a.visibility, 'public');
    await peerRequest(base, { type: 'resolveDmRequest', actor: 'b', topicId: 'profile-dm', data: { accepted: true } });

    const senderState = await (await fetch(base + '/state?actor=a')).json();
    const recipientState = await (await fetch(base + '/state?actor=b')).json();
    assert.equal(senderState.profiles.b.visibility, 'private');
    assert.equal(recipientState.profiles.a.visibility, 'public');
    const unrelatedState = await (await fetch(base + '/state?actor=c')).json();
    assert.equal(unrelatedState.profiles.b, undefined);

    await peerRequest(base, { type: 'profileUpdate', actor: 'b', data: { visibility: 'public' } });
    const nowPublic = await (await fetch(base + '/state?actor=c')).json();
    assert.equal(nowPublic.profiles.b.visibility, 'public');
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('read positions sync per user without exposing another user’s read state', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'komment-read-test-'));
  const server = createSyncServer({ dataFile: path.join(directory, 'state.json') });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    await peerRequest(base, { type: 'markRead', actor: 'a', topicId: 'library', data: { messageId: 'library-m0' } });
    const reader = await (await fetch(base + '/state?actor=a')).json();
    const other = await (await fetch(base + '/state?actor=b')).json();
    assert.equal(reader.readPositions['a:library'].messageId, 'library-m0');
    assert.equal(other.readPositions['a:library'], undefined);
    await assert.rejects(() => peerRequest(base, { type: 'markRead', actor: 'guest-reader', topicId: 'library',
      data: { messageId: 'library-m0' } }), /Join the conversation/);
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('conversation deletion removes its unshared voice and image files', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'komment-delete-media-'));
  const voiceDirectory = path.join(directory, 'voice');
  const imageDirectory = path.join(directory, 'images');
  fs.mkdirSync(voiceDirectory);
  fs.mkdirSync(imageDirectory);
  const voiceId = '12345678-1234-4234-8234-123456789abc.m4a';
  const imageId = '22345678-1234-4234-8234-123456789abc.jpg';
  const sharedVoiceId = '32345678-1234-4234-8234-123456789abc.m4a';
  for (const id of [voiceId, sharedVoiceId]) fs.writeFileSync(path.join(voiceDirectory, id), 'voice');
  fs.writeFileSync(path.join(imageDirectory, imageId), 'image');
  const previous = { topics: [
    { id: 'deleted', messages: [{ uri: '/voice/' + voiceId }, { imageId }, { uri: '/voice/' + sharedVoiceId }] },
    { id: 'retained', messages: [{ uri: '/voice/' + sharedVoiceId }] },
  ] };
  const next = { topics: [{ id: 'retained', messages: [{ uri: '/voice/' + sharedVoiceId }] }] };
  try {
    purgeRemovedConversationMedia(previous, next, voiceDirectory, imageDirectory);
    assert.equal(fs.existsSync(path.join(voiceDirectory, voiceId)), false);
    assert.equal(fs.existsSync(path.join(imageDirectory, imageId)), false);
    assert.equal(fs.existsSync(path.join(voiceDirectory, sharedVoiceId)), true);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});
