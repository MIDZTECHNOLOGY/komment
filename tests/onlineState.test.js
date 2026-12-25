const test = require('node:test');
const assert = require('node:assert/strict');
const { initialState, advanceState, applyAction } = require('../src/onlineState');
const { CAMPUS, VOTE_TIME, DAY } = require('../src/model');

test('two demo participants share a created conversation and messages', () => {
  const now = 1000000000;
  let state = initialState(now);
  state = applyAction(state, { type: 'create', actor: 'a', data: {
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

test('server clock resolves a shared ballot', () => {
  const now = 1000000000;
  let state = initialState(now);
  state = applyAction(state, { type: 'startBallot', actor: 'a', topicId: 'library' }, now);
  state = applyAction(state, { type: 'vote', actor: 'a', topicId: 'library', data: { choice: 'continue' } }, now);
  state = advanceState(state, now + VOTE_TIME);
  const topic = state.topics.find(t => t.id === 'library');
  assert.equal(topic.lastResult.outcome, 'continued');
  assert.ok(topic.expiresAt >= now + DAY);
});
