const test = require('node:test');
const assert = require('node:assert/strict');
const { initialState, advanceState, applyAction } = require('../src/onlineState');
const { CAMPUS, INTERNET_RADIUS_METERS, CREATE_RADIUS_METERS, VOTE_TIME, DAY, visibleTopics } = require('../src/model');
const RULES_VERSION = '2027-01-02-v2';

function stateWithAcceptedRules(now) {
  let state = initialState(now);
  for (const actor of ['a', 'b', 'c']) state = applyAction(state, {
    type: 'acceptRules', actor, data: { version: RULES_VERSION },
  }, now);
  return state;
}

test('two demo participants share a created conversation and messages', () => {
  const now = 1000000000;
  let state = stateWithAcceptedRules(now);
  state = applyAction(state, { type: 'create', actor: 'a', position: CAMPUS, data: {
    id: 'shared', title: 'Study group', category: 'Education', tags: [], audience: 'Everyone', point: CAMPUS,
  } }, now);
  state = applyAction(state, { type: 'join', actor: 'b', topicId: 'shared', position: CAMPUS }, now);
  state = applyAction(state, { type: 'send', actor: 'b', topicId: 'shared', data: { id: 'm1', text: 'Hello' } }, now);
  const topic = state.topics.find(t => t.id === 'shared');
  assert.deepEqual(topic.members, ['a', 'b']);
  assert.equal(topic.messages[0].author, 'b');
  assert.equal(topic.messages[0].text, 'Hello');
  const duplicate = applyAction(state, { type: 'send', actor: 'b', topicId: 'shared', data: { id: 'm1', text: 'Hello' } }, now);
  assert.equal(duplicate, state);
  state = applyAction(state, { type: 'leave', actor: 'a', topicId: 'shared' }, now);
  assert.equal(state.topics.find(t => t.id === 'shared').admin, 'b');
});

test('outside-radius join requests show details only through admin approval and can be accepted or declined', () => {
  const now = 1000000000;
  const outside = { latitude: CAMPUS.latitude, longitude: CAMPUS.longitude + 0.011 };
  let state = stateWithAcceptedRules(now);
  state = applyAction(state, { type: 'create', actor: 'a', position: CAMPUS, data: {
    id: 'boundary-flow', title: 'Campus conversation', category: 'Campus life', tags: [], audience: 'Everyone', point: CAMPUS,
  } }, now);
  state = applyAction(state, { type: 'requestJoin', actor: 'b', topicId: 'boundary-flow', position: outside,
    data: { id: 'request-b' } }, now + 1);

  let topic = state.topics.find(item => item.id === 'boundary-flow');
  assert.deepEqual(topic.members, ['a']);
  assert.equal(topic.joinRequests[0].status, 'pending');
  assert.equal(topic.joinRequests[0].age, 21);
  assert.deepEqual(topic.joinRequests[0].location, outside);
  assert.throws(() => applyAction(state, { type: 'join', actor: 'b', topicId: 'boundary-flow', position: outside }, now + 2), /outside 1 km/);
  assert.throws(() => applyAction(state, { type: 'approveJoin', actor: 'b', topicId: 'boundary-flow', data: { id: 'request-b' } }, now + 2), /Only the conversation admin/);

  state = applyAction(state, { type: 'approveJoin', actor: 'a', topicId: 'boundary-flow', data: { id: 'request-b' } }, now + 3);
  topic = state.topics.find(item => item.id === 'boundary-flow');
  assert.deepEqual(topic.members, ['a', 'b']);
  assert.equal(topic.joinRequests[0].status, 'approved');

  state = applyAction(state, { type: 'requestJoin', actor: 'c', topicId: 'boundary-flow', position: outside,
    data: { id: 'request-c' } }, now + 4);
  state = applyAction(state, { type: 'denyJoin', actor: 'a', topicId: 'boundary-flow', data: { id: 'request-c' } }, now + 5);
  topic = state.topics.find(item => item.id === 'boundary-flow');
  assert.deepEqual(topic.members, ['a', 'b']);
  assert.equal(topic.joinRequests.find(item => item.id === 'request-c').status, 'denied');
  assert.deepEqual(topic.removed, ['c']);
  assert.throws(() => applyAction(state, { type: 'requestJoin', actor: 'c', topicId: 'boundary-flow', position: outside,
    data: { id: 'request-c-again' } }, now + 6), /cannot rejoin or request access/);
  assert.throws(() => applyAction(state, { type: 'join', actor: 'c', topicId: 'boundary-flow', position: CAMPUS }, now + 6),
    /cannot rejoin or request access/);

  state = applyAction(state, { type: 'remove', actor: 'a', topicId: 'boundary-flow', data: { id: 'b' } }, now + 7);
  assert.throws(() => applyAction(state, { type: 'join', actor: 'b', topicId: 'boundary-flow', position: CAMPUS }, now + 8),
    /cannot rejoin or request access/);
  assert.throws(() => applyAction(state, { type: 'requestJoin', actor: 'b', topicId: 'boundary-flow', position: outside,
    data: { id: 'request-b-again' } }, now + 8), /cannot rejoin or request access/);
});

test('DM requests stay private until the recipient accepts, then support two-way chat', () => {
  const now = 1000000000;
  let state = stateWithAcceptedRules(now);
  state = applyAction(state, { type: 'dmRequest', actor: 'a', data: { id: 'dm-a-b', recipient: 'b', text: 'Hello privately' } }, now + 1);
  let dm = state.topics.find(item => item.id === 'dm-a-b');
  assert.equal(dm.dmStatus, 'pending');
  assert.deepEqual(dm.members, []);
  assert.equal(dm.messages[0].text, 'Hello privately');
  assert.equal(visibleTopics([dm], null, CAMPUS, now + 1).length, 0);
  assert.throws(() => applyAction(state, { type: 'send', actor: 'a', topicId: dm.id, data: { id: 'blocked', text: 'Too soon' } }, now + 2),
    /recipient must accept/);
  assert.throws(() => applyAction(state, { type: 'resolveDmRequest', actor: 'a', topicId: dm.id, data: { accepted: true } }, now + 2),
    /Only the recipient/);

  state = applyAction(state, { type: 'resolveDmRequest', actor: 'b', topicId: dm.id, data: { accepted: true } }, now + 3);
  dm = state.topics.find(item => item.id === 'dm-a-b');
  assert.equal(dm.dmStatus, 'active');
  assert.deepEqual(dm.members, ['a', 'b']);
  state = applyAction(state, { type: 'send', actor: 'a', topicId: dm.id, data: { id: 'dm-message-a', text: 'Hello privately' } }, now + 4);
  state = applyAction(state, { type: 'send', actor: 'b', topicId: dm.id, data: { id: 'dm-message-b', text: 'Reply privately' } }, now + 5);
  dm = state.topics.find(item => item.id === 'dm-a-b');
  assert.deepEqual(dm.messages.map(message => message.author), ['a', 'a', 'b']);
});

test('conversation creation is allowed within 1 km and blocked beyond it', () => {
  const now = 1000000000;
  let state = stateWithAcceptedRules(now);
  const withinRadius = { latitude: CAMPUS.latitude + 0.004, longitude: CAMPUS.longitude };
  const beyondRadius = { latitude: CAMPUS.latitude + 0.011, longitude: CAMPUS.longitude };
  assert.equal(CREATE_RADIUS_METERS, 1000);
  state = applyAction(state, { type: 'create', actor: 'a', position: CAMPUS, data: {
    id: 'nearby-create', title: 'Nearby topic', category: 'Campus life', tags: [], audience: 'Everyone', point: withinRadius,
  } }, now);
  assert.ok(state.topics.some(topic => topic.id === 'nearby-create'));
  assert.throws(() => applyAction(state, { type: 'create', actor: 'a', position: CAMPUS, data: {
    id: 'far-create', title: 'Far topic', category: 'Campus life', tags: [], audience: 'Everyone', point: beyondRadius,
  } }, now), /within 1 km/);
});

test('direct internet joining works within 1 km', () => {
  const now = 1000000000;
  const withinRadius = { latitude: CAMPUS.latitude + 0.0085, longitude: CAMPUS.longitude };
  let state = stateWithAcceptedRules(now);
  state = applyAction(state, { type: 'create', actor: 'a', position: CAMPUS, data: {
    id: 'internet-join', title: 'Internet radius test', category: 'Campus life', tags: [], audience: 'Everyone', point: CAMPUS,
  } }, now);
  state = applyAction(state, { type: 'join', actor: 'b', topicId: 'internet-join', position: withinRadius }, now + 1);
  assert.deepEqual(state.topics.find(topic => topic.id === 'internet-join').members, ['a', 'b']);
  assert.equal(INTERNET_RADIUS_METERS, 1000);
});

test('only the current admin can schedule deletion and members can start a keep-open vote', () => {
  const now = 1000000000;
  let state = stateWithAcceptedRules(now);
  state = applyAction(state, { type: 'join', actor: 'b', topicId: 'library', position: CAMPUS }, now);
  assert.throws(() => applyAction(state, { type: 'deleteConversation', actor: 'b', topicId: 'library' }, now), /Only the conversation admin/);
  state = applyAction(state, { type: 'deleteConversation', actor: 'a', topicId: 'library' }, now);
  let topic = state.topics.find(item => item.id === 'library');
  assert.equal(topic.deleteRequest.deleteAt, now + VOTE_TIME);
  state = applyAction(state, { type: 'startKeepOpenVote', actor: 'b', topicId: 'library' }, now + 1000);
  topic = state.topics.find(item => item.id === 'library');
  assert.equal(topic.ballot.purpose, 'keepConversation');
  assert.equal(topic.ballot.endsAt, topic.deleteRequest.deleteAt);
});

test('shared state removes a conversation at the no-vote deletion deadline', () => {
  const now = 1000000000;
  let state = stateWithAcceptedRules(now);
  state = applyAction(state, { type: 'create', actor: 'a', position: CAMPUS, data: {
    id: 'scheduled-delete', title: 'Delete test', category: 'Campus life', tags: [], audience: 'Everyone', point: CAMPUS,
  } }, now);
  state = applyAction(state, { type: 'join', actor: 'b', topicId: 'scheduled-delete', position: CAMPUS }, now + 1);
  state = applyAction(state, { type: 'deleteConversation', actor: 'a', topicId: 'scheduled-delete' }, now + 2);
  state = advanceState(state, now + 2 + VOTE_TIME - 1);
  assert.ok(state.topics.some(topic => topic.id === 'scheduled-delete'));
  state = advanceState(state, now + 2 + VOTE_TIME);
  assert.equal(state.topics.some(topic => topic.id === 'scheduled-delete'), false);
});

test('server clock resolves a shared ballot', () => {
  const now = 1000000000;
  let state = stateWithAcceptedRules(now);
  state = applyAction(state, { type: 'startBallot', actor: 'a', topicId: 'library' }, now);
  state = applyAction(state, { type: 'vote', actor: 'a', topicId: 'library', data: { choice: 'continue' } }, now);
  state = advanceState(state, now + VOTE_TIME);
  const topic = state.topics.find(t => t.id === 'library');
  assert.equal(topic.lastResult.outcome, 'continued');
  assert.ok(topic.expiresAt >= now + DAY);
});
