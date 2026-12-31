function isQueuedText(action) {
  return action?.type === 'send' && typeof action.data?.text === 'string' && !!action.data.id;
}
function enqueue(outbox, action, now = Date.now()) {
  if (!isQueuedText(action) || outbox.some(item => item.action.data.id === action.data.id)) return outbox;
  return [...outbox, { action, createdAt: now, status: 'pending' }];
}
function removeQueued(outbox, id) {
  return outbox.filter(item => item.action.data.id !== id);
}
function markQueued(outbox, id, status, error) {
  return outbox.map(item => item.action.data.id === id ? { ...item, status, error } : item);
}
function mergeOutbox(topics, outbox, actor) {
  return topics.map(topic => {
    const items = outbox.filter(item => item.action.actor === actor && item.action.topicId === topic.id &&
      !topic.messages.some(message => message.id === item.action.data.id));
    if (!items.length) return topic;
    const messages = items.map(item => ({ id: item.action.data.id, author: actor, text: item.action.data.text,
      ...(item.action.data.replyTo ? { replyTo: item.action.data.replyTo } : {}),
      mentionIds: item.action.data.mentionIds || [],
      createdAt: item.createdAt, pending: item.status, error: item.error }));
    return { ...topic, messages: [...topic.messages, ...messages],
      updatedAt: Math.max(topic.updatedAt, ...messages.map(m => m.createdAt)) };
  });
}
module.exports = { isQueuedText, enqueue, removeQueued, markQueued, mergeOutbox };
