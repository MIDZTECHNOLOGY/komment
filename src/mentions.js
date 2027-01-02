function containsAllMention(text = '') {
  return /(?:^|\s)@all(?=\s|[.,!?;:]|$)/i.test(String(text));
}

function mentionTargets(topic, text = '', replyTo, actor) {
  if (topic.kind === 'dm') return [];
  const targets = new Set();
  const value = String(text);
  for (const match of value.matchAll(/(?:^|\s)@User(\d+)(?=\s|[.,!?;:]|$)/gi)) {
    const member = topic.members[Number(match[1]) - 1];
    if (member) targets.add(member);
  }
  if (topic.admin === actor && containsAllMention(value))
    topic.members.forEach(id => targets.add(id));
  const original = replyTo && topic.messages.find(message => message.id === replyTo);
  if (original && topic.members.includes(original.author)) targets.add(original.author);
  targets.delete(actor);
  return [...targets];
}

function hasUnreadMention(topic, actor, readPosition, blockedUsers = []) {
  if (!actor || topic.kind === 'dm') return false;
  const lastRead = topic.messages.findIndex(message => message.id === readPosition?.messageId);
  return topic.messages.slice(lastRead + 1).some(message => message.author !== actor &&
    !blockedUsers.includes(message.author) && message.mentionIds?.includes(actor));
}

module.exports = { mentionTargets, hasUnreadMention, containsAllMention };
