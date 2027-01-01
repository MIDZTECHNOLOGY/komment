const test = require('node:test');
const assert = require('node:assert/strict');
const { countUnreadMessages, hasUnreadMessages } = require('../src/unreadMessages');

const topic = { messages: [
  { id: 'm1', author: 'other' },
  { id: 'm2', author: 'me' },
  { id: 'm3', author: 'other' },
  { id: 'm4', author: 'other' },
] };

test('unread count includes only incoming messages after the last read message', () => {
  assert.equal(countUnreadMessages(topic, 'me', { messageId: 'm2' }), 2);
  assert.equal(hasUnreadMessages(topic, 'me', { messageId: 'm2' }), true);
});

test('unread count is zero at the latest read message and excludes own messages', () => {
  assert.equal(countUnreadMessages(topic, 'me', { messageId: 'm4' }), 0);
  assert.equal(countUnreadMessages({ messages: [{ id: 'm1', author: 'me' }] }, 'me'), 0);
  assert.equal(hasUnreadMessages(topic, 'me', { messageId: 'm4' }), false);
});
