const test = require('node:test');
const assert = require('node:assert/strict');
const m = require('../src/model');

test('classification responds to topic and tags', () => {
  assert.equal(m.classify('Study group').rating, 'PG');
  assert.equal(m.classify('Discussion', ['Adult'], 'Women').rating, 'Adult');
  assert.equal(m.classify('18+ discussion').rating, 'Adult');
  assert.equal(m.classify('Study group', [], 'Men').audience, 'Men');
});

test('guest discovery includes public PG topics across the map', () => {
  const now = 1000000000;
  const topics = m.seed(now);
  assert.deepEqual(m.visibleTopics(topics, null, m.CAMPUS, now).map(t => t.id), ['library', 'campus', 'sports', 'tech']);
  assert.equal(m.visibleTopics(topics, m.PEOPLE[0], m.CAMPUS, now).length, 4);
  assert.equal(m.eligible(null, { rating: 'Adult', audience: 'Everyone' }), false);
  assert.equal(m.eligible(m.PEOPLE[1], { rating: 'PG', audience: 'Women' }), false);
});

test('admin succession follows join order', () => {
  const t = m.removeMember(m.seed(1000)[0], 'a');
  assert.deepEqual(t.members.slice(0, 2), ['b', 'c']);
  assert.equal(t.admin, 'b');
  assert.deepEqual(m.join(t, 'b').members, t.members);
});

test('majority closes at the deadline and each member has one vote', () => {
  const now = 1000;
  let t = m.startBallot(m.seed(now)[0], now);
  t = m.castVote(t, 'a', 'close', now);
  t = m.castVote(t, 'b', 'close', now);
  t = m.castVote(t, 'c', 'continue', now);
  assert.equal(m.tick(t, now + m.VOTE_TIME - 1).closed, false);
  assert.equal(m.tick(t, now + m.VOTE_TIME).closed, true);
});

test('continuation starts a new 24 hour cycle', () => {
  const now = 1000;
  let t = m.startBallot(m.seed(now)[0], now);
  const expiry = t.expiresAt;
  t = m.castVote(t, 'a', 'continue', now);
  t = m.tick(t, now + m.VOTE_TIME);
  assert.equal(t.expiresAt, expiry + m.DAY);
  assert.equal(t.cycle, 1);
  assert.equal(t.ballotUsed, false);
});

test('automatic vote and ties respect expiry', () => {
  const now = 1000;
  let t = m.seed(now)[0];
  t = m.tick(t, t.expiresAt - m.VOTE_TIME);
  assert.equal(t.ballot.automatic, true);
  assert.deepEqual(m.castVote(t, 'a', 'close', t.ballot.endsAt - 1).ballot.votes, {});
  t = m.castVote(t, 'b', 'close', t.ballot.endsAt - 1);
  t = m.castVote(t, 'c', 'continue', t.ballot.endsAt - 1);
  assert.equal(m.tick(t, t.ballot.endsAt).closed, true);
});
