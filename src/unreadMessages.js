function countUnreadMessages(topic, actor, readPosition) {
  const messages = topic?.messages || [];
  if (!messages.length) return 0;
  const lastReadIndex = readPosition?.messageId
    ? messages.findIndex(message => message.id === readPosition.messageId)
    : -1;
  return messages.slice(lastReadIndex + 1).filter(message => message.author !== actor).length;
}

function hasUnreadMessages(topic, actor, readPosition) {
  return countUnreadMessages(topic, actor, readPosition) > 0;
}

module.exports = { countUnreadMessages, hasUnreadMessages };
