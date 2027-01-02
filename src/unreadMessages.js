function countUnreadMessages(topic, actor, readPosition, blockedUsers = []) {
  const messages = topic?.messages || [];
  if (!messages.length) return 0;
  const lastReadIndex = readPosition?.messageId
    ? messages.findIndex(message => message.id === readPosition.messageId)
    : -1;
  return messages.slice(lastReadIndex + 1).filter(message => message.author !== actor && !blockedUsers.includes(message.author)).length;
}

function hasUnreadMessages(topic, actor, readPosition, blockedUsers = []) {
  return countUnreadMessages(topic, actor, readPosition, blockedUsers) > 0;
}

function countUnreadMessagesAcrossTopics(topics, actor, readPositions = {}, blockedUsers = []) {
  return topics.reduce((count, topic) => count + countUnreadMessages(
    topic, actor, readPositions[`${actor}:${topic.id}`], blockedUsers), 0);
}

function countUnreadConversations(topics, actor, readPositions = {}, blockedUsers = []) {
  return topics.reduce((count, topic) => count + (hasUnreadMessages(
    topic, actor, readPositions[`${actor}:${topic.id}`], blockedUsers) ? 1 : 0), 0);
}

module.exports = { countUnreadMessages, hasUnreadMessages, countUnreadMessagesAcrossTopics, countUnreadConversations };
