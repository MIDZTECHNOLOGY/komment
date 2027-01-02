const { randomId } = require('./syncIds');
const { isVoiceId } = require('./voiceFormats');
const { isImageId } = require('./imageFormats');
const { mentionTargets, containsAllMention } = require('./mentions');
const { inspectTextContent } = require('./contentFilter');
const moderationPolicy = require('./moderationPolicy');
const { DAY, VOTE_TIME, INTERNET_RADIUS_METERS, CREATE_RADIUS_METERS, PEOPLE, distance, classify, eligible, seed, visibleTopics, join, requestJoin, createDmRequest, resolveDmRequest, reactToMessage, isEmojiReaction, resolveJoinRequest, removeMember, extend, startBallot, requestDeletion, startKeepOpenVote, castVote, tick } = require('./model');

const RULES_VERSION = '2027-01-02-v2';
const DEMO_MODERATORS = ['a'];
const REPORT_REASONS = ['harassment', 'threats', 'targeted-violence', 'sexual-content', 'child-safety', 'personal-information', 'spam', 'other'];

function initialState(now = Date.now()) {
  return { revision: 0, topics: seed(now), verified: ['a', 'b'], profiles: {}, readPositions: {},
    ruleAcceptances: {}, blocks: {}, reports: [], appeals: [], restrictedUsers: {} };
}

function advanceState(state, now) {
  const updated = state.topics.map(t => tick(t, now));
  const topics = updated.filter(Boolean);
  return topics.length !== state.topics.length || topics.some((t, i) => t !== state.topics[i])
    ? { ...state, topics, revision: state.revision + 1 } : state;
}

function deleteAccountData(state, actor) {
  const deletedMessageIds = new Set();
  const deletedTopicIds = new Set();
  for (const topic of state.topics || []) {
    const deleteDm = topic.kind === 'dm' && [topic.requester, topic.recipient, ...(topic.members || [])].includes(actor);
    for (const message of topic.messages || []) if (deleteDm || message.author === actor) deletedMessageIds.add(message.id);
  }
  const topics = (state.topics || []).flatMap(topic => {
    if (topic.kind === 'dm' && [topic.requester, topic.recipient, ...(topic.members || [])].includes(actor)) {
      deletedTopicIds.add(topic.id);
      return [];
    }
    const wasMember = (topic.members || []).includes(actor);
    const members = (topic.members || []).filter(id => id !== actor);
    const messages = (topic.messages || []).flatMap(message => {
      if (message.author === actor) return [];
      const reactions = { ...(message.reactions || {}) };
      delete reactions[actor];
      const replyId = typeof message.replyTo === 'string' ? message.replyTo
        : message.replyTo?.messageId || message.replyTo?.id;
      const { replyTo, replyPreview, ...rest } = message;
      return [{ ...rest,
        ...(Object.keys(reactions).length ? { reactions } : {}),
        ...(Array.isArray(message.mentionIds) ? { mentionIds: message.mentionIds.filter(id => id !== actor) } : {}),
        ...(replyId && deletedMessageIds.has(replyId) ? {} : replyTo !== undefined ? { replyTo } : {}),
        ...(replyId && deletedMessageIds.has(replyId) ? {} : replyPreview !== undefined ? { replyPreview } : {}),
      }];
    });
    if (wasMember && !members.length) {
      deletedTopicIds.add(topic.id);
      return [];
    }
    const votes = topic.ballot?.votes ? { ...topic.ballot.votes } : null;
    if (votes) delete votes[actor];
    return [{ ...topic, members, messages,
      joinRequests: (topic.joinRequests || []).filter(request => request.actor !== actor),
      removed: (topic.removed || []).filter(id => id !== actor),
      admin: topic.admin === actor ? (members[0] || null) : topic.admin,
      ...(topic.ballot ? { ballot: { ...topic.ballot, votes: votes || {} } } : {}),
    }];
  });
  const blocks = Object.fromEntries(Object.entries(state.blocks || {}).flatMap(([owner, ids]) => {
    if (owner === actor) return [];
    const remaining = (ids || []).filter(id => id !== actor);
    return remaining.length ? [[owner, remaining]] : [];
  }));
  const anonymizeReviewer = item => ({ ...item,
    ...(item.reviewedBy === actor ? { reviewedBy: 'deleted-account' } : {}),
    ...(item.assignedReviewerId === actor ? { assignedReviewerId: null } : {}),
    ...(item.backupReviewerId === actor ? { backupReviewerId: null } : {}),
    actions: (item.actions || []).map(action => action.reviewedBy === actor
      ? { ...action, reviewedBy: 'deleted-account' } : action),
  });
  const reports = (state.reports || []).filter(report => report.reporter !== actor && report.targetId !== actor &&
    report.targetAuthor !== actor && !deletedTopicIds.has(report.topicId) &&
    !(report.targetType === 'message' && deletedMessageIds.has(report.targetId)) &&
    !(report.targetType === 'conversation' && deletedTopicIds.has(report.targetId))).map(anonymizeReviewer);
  const appeals = (state.appeals || []).filter(appeal => appeal.actor !== actor).map(anonymizeReviewer);
  const readPositions = Object.fromEntries(Object.entries(state.readPositions || {}).filter(([key]) => !key.startsWith(actor + ':')));
  const restrictedUsers = { ...(state.restrictedUsers || {}) };
  delete restrictedUsers[actor];
  const ruleAcceptances = { ...(state.ruleAcceptances || {}) };
  delete ruleAcceptances[actor];
  const profiles = { ...(state.profiles || {}) };
  delete profiles[actor];
  return { ...state, topics, verified: (state.verified || []).filter(id => id !== actor), profiles,
    readPositions, ruleAcceptances, blocks, reports, appeals, restrictedUsers,
    revision: (state.revision || 0) + 1 };
}

function applyAction(state, action, now = Date.now(), access = {}) {
  const { type, actor, topicId, data = {}, position } = action || {};
  const person = PEOPLE.find(p => p.id === actor);
  const guest = actor === 'guest' || (typeof actor === 'string' && /^guest-[a-z0-9-]+$/.test(actor));
  if (!person && !guest) throw new Error('Choose a demo account.');
  const current = person && { ...person, verified: state.verified.includes(actor) };
  const acceptedRules = state.ruleAcceptances?.[actor]?.version === RULES_VERSION;
  const requireRules = () => { if (!acceptedRules) throw new Error('Please review and accept the community rules before posting or sending a request.'); };
  if (type === 'acceptRules') {
    if (data.version !== RULES_VERSION) throw new Error('The community rules have changed. Review the latest version before accepting.');
    if (acceptedRules) return state;
    return { ...state, ruleAcceptances: { ...(state.ruleAcceptances || {}), [actor]: { version: RULES_VERSION, acceptedAt: now } }, revision: state.revision + 1 };
  }
  if (type === 'deleteAccount') {
    return deleteAccountData(state, actor);
  }
  if (type === 'blockUser' || type === 'unblockUser') {
    const targetId = String(data.userId || '');
    const validTarget = PEOPLE.some(candidate => candidate.id === targetId) || /^guest-[a-z0-9-]+$/.test(targetId);
    if (!validTarget || targetId === actor) throw new Error('Choose another available account to block.');
    const blocks = { ...(state.blocks || {}) };
    const currentBlocks = new Set(blocks[actor] || []);
    if (type === 'blockUser') currentBlocks.add(targetId); else currentBlocks.delete(targetId);
    const nextList = [...currentBlocks];
    if (JSON.stringify(nextList) === JSON.stringify(blocks[actor] || [])) return state;
    if (nextList.length) blocks[actor] = nextList; else delete blocks[actor];
    return { ...state, blocks, revision: state.revision + 1 };
  }
  if (type === 'report') {
    const targetType = String(data.targetType || '');
    const targetId = String(data.targetId || '');
    const reason = String(data.reason || '');
    const details = String(data.details || '').trim().slice(0, 500);
    if (!['message', 'conversation', 'user'].includes(targetType) || !REPORT_REASONS.includes(reason))
      throw new Error('Choose what to report and a report reason.');
    if (targetId === actor) throw new Error('You cannot report your own account.');
    const topic = data.topicId ? state.topics.find(item => item.id === String(data.topicId)) : null;
    if (targetType !== 'user' && !topic) throw new Error('This conversation is unavailable.');
    if (topic?.kind === 'dm' && topic.requester !== actor && topic.recipient !== actor)
      throw new Error('You cannot report a private conversation you are not part of.');
    if (topic && topic.kind !== 'dm' && targetType !== 'user' && !topic.members?.includes(actor))
      throw new Error('Join this conversation before reporting its content.');
    if (targetType === 'message' && !topic.messages?.some(message => message.id === targetId))
      throw new Error('This message is no longer available.');
    if (targetType === 'conversation' && !topic) throw new Error('This conversation is unavailable.');
    if (targetType === 'user') {
      const known = PEOPLE.some(candidate => candidate.id === targetId) || /^guest-[a-z0-9-]+$/.test(targetId);
      if (!known) throw new Error('This account is unavailable.');
      if (topic) {
        const targetInTopic = topic.kind === 'dm'
          ? [topic.requester, topic.recipient].includes(targetId)
          : topic.members?.includes(targetId) || topic.messages?.some(message => message.author === targetId);
        if (!targetInTopic) throw new Error('This account is not part of the selected conversation.');
      }
    }
    const id = String(data.id || randomId());
    if ((state.reports || []).some(item => item.id === id)) return state;
    const reportedMessage = targetType === 'message' ? topic.messages.find(message => message.id === targetId) : null;
    const contextualMessage = targetType === 'user' && topic?.kind === 'dm' ? topic.messages?.[0] : null;
    const targetPreview = reportedMessage
      ? (reportedMessage.text?.trim() || (reportedMessage.voiceId || reportedMessage.uri ? 'Voice note' : reportedMessage.imageId || reportedMessage.imageUri ? 'Image attachment' : 'Message')).slice(0, 400)
      : targetType === 'conversation' ? topic?.title : contextualMessage?.text?.trim()?.slice(0, 400);
    const childSafety = reason === 'child-safety';
    const schedule = moderationPolicy.reportSchedule(reason, now);
    const report = { id, reporter: actor, targetType, targetId, ...(topic ? { topicId: topic.id, conversationTitle: topic.title } : {}),
      ...(reportedMessage ? { targetAuthor: reportedMessage.author } : {}), ...(targetPreview ? { targetPreview } : {}), reason,
      ...(details ? { details } : {}), createdAt: now, status: 'open',
      ...schedule, priority: childSafety ? 'urgent' : 'standard', triageStatus: childSafety ? 'urgent-review' : 'new', actions: [] };
    return { ...state, reports: [...(state.reports || []), report], revision: state.revision + 1 };
  }
  if (type === 'resolveReport') {
    const reviewerId = access.moderatorId || (DEMO_MODERATORS.includes(actor) ? moderationPolicy.DEMO_REVIEWERS[0].id : null);
    if (!reviewerId) throw new Error('Only an authorized moderator can review reports.');
    const reportId = String(data.reportId || '');
    const outcome = String(data.outcome || '');
    const report = (state.reports || []).find(item => item.id === reportId && item.status === 'open');
    if (!report) throw new Error('This report has already been reviewed.');
    if (!['dismiss', 'remove-content', 'restrict-user'].includes(outcome)) throw new Error('Choose a moderation outcome.');
    let topics = state.topics;
    let restrictedUsers = state.restrictedUsers || {};
    if (outcome === 'remove-content') {
      if (report.targetType === 'message' && report.topicId) topics = topics.map(item => item.id === report.topicId
        ? { ...item, messages: item.messages.filter(message => message.id !== report.targetId), updatedAt: now } : item);
      else if (report.targetType === 'conversation' && report.topicId) topics = topics.filter(item => item.id !== report.topicId);
      else throw new Error('Only reported messages or conversations can be removed.');
    }
    if (outcome === 'restrict-user') {
      const targetId = report.targetType === 'user' ? report.targetId
        : state.topics.find(item => item.id === report.topicId)?.messages?.find(message => message.id === report.targetId)?.author;
      if (!targetId) throw new Error('The reported account is unavailable.');
      restrictedUsers = { ...restrictedUsers, [targetId]: true };
    }
    const responseTargetHours = report.responseTargetHours || moderationPolicy.reportTargetHours(report.reason);
    const reviewDueAt = report.reviewDueAt || report.createdAt + responseTargetHours * moderationPolicy.HOUR_MS;
    const reports = state.reports.map(item => item.id === reportId ? { ...item, status: outcome === 'dismiss' ? 'dismissed' : 'actioned',
      triageStatus: 'resolved', responseTargetHours, reviewDueAt, reviewTargetMet: now <= reviewDueAt,
      reviewedAt: now, reviewedBy: reviewerId, actions: [...(item.actions || []), { outcome, reviewedBy: reviewerId, createdAt: now }] } : item);
    return { ...state, topics, restrictedUsers, reports, revision: state.revision + 1 };
  }
  if (type === 'appealRestriction') {
    if (!state.restrictedUsers?.[actor]) throw new Error('There is no active posting restriction to appeal.');
    const details = String(data.details || '').trim().slice(0, 500);
    if (details.length < 10) throw new Error('Add at least 10 characters so the moderator can review your appeal.');
    if ((state.appeals || []).some(appeal => appeal.actor === actor && appeal.status === 'open'))
      throw new Error('You already have an appeal waiting for review.');
    const appeal = { id: String(data.id || randomId()), actor, details, createdAt: now, status: 'open',
      ...moderationPolicy.appealSchedule(now), actions: [] };
    return { ...state, appeals: [...(state.appeals || []), appeal], revision: state.revision + 1 };
  }
  if (type === 'resolveAppeal') {
    const reviewerId = access.moderatorId || (DEMO_MODERATORS.includes(actor) ? moderationPolicy.DEMO_REVIEWERS[0].id : null);
    if (!reviewerId) throw new Error('Only an authorized moderator can review appeals.');
    const appealId = String(data.appealId || '');
    const outcome = String(data.outcome || '');
    const appeal = (state.appeals || []).find(item => item.id === appealId && item.status === 'open');
    if (!appeal) throw new Error('This appeal has already been reviewed.');
    if (!['uphold', 'restore'].includes(outcome)) throw new Error('Choose an appeal outcome.');
    const restrictedUsers = { ...(state.restrictedUsers || {}) };
    if (outcome === 'restore') delete restrictedUsers[appeal.actor];
    const responseTargetHours = appeal.responseTargetHours || moderationPolicy.DEMO_RESPONSE_TARGETS.appealHours;
    const reviewDueAt = appeal.reviewDueAt || appeal.createdAt + responseTargetHours * moderationPolicy.HOUR_MS;
    const appeals = state.appeals.map(item => item.id === appealId ? { ...item,
      status: outcome === 'restore' ? 'restored' : 'upheld', triageStatus: 'resolved', responseTargetHours, reviewDueAt,
      reviewTargetMet: now <= reviewDueAt, reviewedAt: now, reviewedBy: reviewerId,
      actions: [...(item.actions || []), { outcome, reviewedBy: reviewerId, createdAt: now }] } : item);
    return { ...state, appeals, restrictedUsers, revision: state.revision + 1 };
  }
  if (type === 'verify') {
    if (!person) throw new Error('Sign in first.');
    return state.verified.includes(actor) ? state : { ...state, verified: [...state.verified, actor], revision: state.revision + 1 };
  }
  if (type === 'profileUpdate') {
    if (!person) throw new Error('Sign in to edit your profile.');
    if (data.photoId !== undefined && data.photoId !== null) requireRules();
    if (data.visibility !== undefined && !['private', 'public'].includes(data.visibility))
      throw new Error('Choose a valid profile visibility setting.');
    if (data.photoId !== undefined && data.photoId !== null && !isImageId(data.photoId))
      throw new Error('Choose a valid profile picture.');
    const previous = state.profiles?.[actor] || { visibility: 'private' };
    const profile = { ...previous,
      ...(data.visibility !== undefined ? { visibility: data.visibility } : {}),
      ...(data.photoId !== undefined ? { photoId: data.photoId } : {}),
    };
    if (JSON.stringify(profile) === JSON.stringify(previous)) return state;
    return { ...state, profiles: { ...(state.profiles || {}), [actor]: profile }, revision: state.revision + 1 };
  }
  if (type === 'markRead') {
    const topic = state.topics.find(item => item.id === topicId);
    if (!topic) throw new Error('Conversation is unavailable.');
    const canRead = topic.kind === 'dm'
      ? topic.dmStatus === 'pending' ? topic.recipient === actor : topic.members?.includes(actor)
      : topic.members?.includes(actor);
    if (!canRead) throw new Error('Join the conversation before updating its read status.');
    const messageId = String(data.messageId || '');
    if (!topic.messages?.some(message => message.id === messageId)) throw new Error('Message is unavailable.');
    const key = actor + ':' + topicId;
    const previousId = state.readPositions?.[key]?.messageId;
    const previousIndex = topic.messages.findIndex(message => message.id === previousId);
    const messageIndex = topic.messages.findIndex(message => message.id === messageId);
    if (previousIndex >= messageIndex) return state;
    return { ...state, readPositions: { ...(state.readPositions || {}), [key]: { messageId } }, revision: state.revision + 1 };
  }
  if (type === 'dmRequest') {
    requireRules();
    const recipient = String(data.recipient || '');
    if (recipient === actor || !PEOPLE.some(candidate => candidate.id === recipient))
      throw new Error('Choose another available demo account.');
    if (state.blocks?.[actor]?.includes(recipient) || state.blocks?.[recipient]?.includes(actor))
      throw new Error('A message request cannot be sent because one of these accounts has blocked the other.');
    const text = String(data.text || '').trim();
    if (!text || text.length > 1000) throw new Error('Write a message up to 1000 characters to send a DM request.');
    const filter = inspectTextContent(text, { scope: 'private' });
    if (!filter.allowed) throw new Error(filter.message);
    const duplicate = state.topics.find(item => item.kind === 'dm' &&
      ((item.requester === actor && item.recipient === recipient) || (item.requester === recipient && item.recipient === actor)) &&
      (item.dmStatus === 'active' || item.dmStatus === 'pending'));
    if (duplicate?.dmStatus === 'active') throw new Error('You already have a private chat with this person.');
    if (duplicate?.requester === actor) throw new Error('A DM request to this person is already pending.');
    if (duplicate?.recipient === actor) throw new Error('This person has already sent you a request. Check DM requests.');
    const id = String(data.id || randomId());
    return { ...state, topics: [...state.topics, createDmRequest(actor, recipient, id, text, now)], revision: state.revision + 1 };
  }
  if (type === 'resolveDmRequest') {
    const dm = state.topics.find(item => item.id === topicId && item.kind === 'dm');
    if (!dm || dm.dmStatus !== 'pending') throw new Error('This DM request is no longer pending.');
    if (dm.recipient !== actor) throw new Error('Only the recipient can review this DM request.');
    if (state.blocks?.[dm.requester]?.includes(actor) || state.blocks?.[actor]?.includes(dm.requester))
      throw new Error('This request cannot be accepted because one of these accounts has blocked the other.');
    const next = resolveDmRequest(dm, actor, data.accepted === true, now);
    return { ...state, topics: state.topics.map(item => item.id === dm.id ? next : item), revision: state.revision + 1 };
  }
  if (type === 'create') {
    requireRules();
    if (state.restrictedUsers?.[actor]) throw new Error('This account cannot post while a moderation restriction is active.');
    if (!current) throw new Error('Sign in to create a conversation.');
    const title = String(data.title || '').trim();
    if (!title || title.length > 100 || !Number.isFinite(data.point?.latitude) || !Number.isFinite(data.point?.longitude))
      throw new Error('Enter a topic and a location.');
    const filter = inspectTextContent([title, ...(Array.isArray(data.tags) ? data.tags : [])].join(' '));
    if (!filter.allowed) throw new Error(filter.message);
    if (!position || distance(position, data.point) > CREATE_RADIUS_METERS)
      throw new Error('You can create a conversation only within 1 km of your current location.');
    const tags = Array.isArray(data.tags) ? data.tags.map(String).slice(0, 12) : [];
    const audience = ['Everyone', 'Women', 'Men'].includes(data.audience) ? data.audience : 'Everyone';
    const classification = classify(title, tags, audience);
    if (!eligible(current, classification)) throw new Error('This demo account cannot publish that audience or rating.');
    const id = String(data.id || randomId());
    if (state.topics.some(t => t.id === id)) return state;
    const place = state.topics.find(t => !t.closed && distance(t.point, data.point) <= 20 &&
      distance(position, t.point) <= CREATE_RADIUS_METERS);
    const topic = { id, title, category: String(data.category || 'Campus life'), tags, ...classification,
      point: place ? place.point : data.point, placeId: place ? place.placeId : id,
      members: [actor], admin: actor, cycle: 0, expiresAt: now + DAY, ballot: null, ballotUsed: false,
      closed: false, updatedAt: now, messages: [], joinRequests: [] };
    return { ...state, topics: [...state.topics, topic], revision: state.revision + 1 };
  }
  const topic = state.topics.find(t => t.id === topicId);
  if (!topic || (topic.closed && type !== 'deleteMessage')) throw new Error('Conversation is unavailable.');
  if (topic.kind === 'dm' && topic.dmStatus !== 'active') throw new Error('The recipient must accept this DM request before messaging.');
  if (topic.kind === 'dm') {
    const peer = topic.requester === actor ? topic.recipient : topic.requester;
    if (state.blocks?.[actor]?.includes(peer) || state.blocks?.[peer]?.includes(actor))
      throw new Error('Messaging is unavailable because one of these accounts has blocked the other.');
  }
  if (topic.kind === 'dm' && !['send', 'deleteMessage', 'react'].includes(type)) throw new Error('Group conversation controls are unavailable in DMs.');
  if (type === 'requestJoin') {
    if (topic.members.includes(actor)) throw new Error('You are already in this conversation.');
    if (topic.removed?.includes(actor)) throw new Error('You cannot rejoin or request access to this conversation again.');
    if (!position || !Number.isFinite(position.latitude) || !Number.isFinite(position.longitude))
      throw new Error('Location is needed to request access from outside the boundary.');
    if (!eligible(current, topic)) throw new Error('This conversation is not available for your account.');
    if (distance(position, topic.point) <= INTERNET_RADIUS_METERS)
      throw new Error('You are within 1 km. Join the conversation directly.');
    const existing = (topic.joinRequests || []).find(request => request.actor === actor && request.status === 'pending');
    if (existing) return state;
    const id = String(data.id || randomId());
    const next = requestJoin(topic, current || { id: actor, age: null }, position, id, now);
    return { ...state, topics: state.topics.map(t => t.id === topicId ? next : t), revision: state.revision + 1 };
  }
  if (type === 'approveJoin' || type === 'denyJoin') {
    if (topic.admin !== actor) throw new Error('Only the conversation admin can review join requests.');
    const request = (topic.joinRequests || []).find(item => item.id === String(data.id || '') && item.status === 'pending');
    if (!request) throw new Error('This join request is no longer pending.');
    const requester = PEOPLE.find(candidate => candidate.id === request.actor);
    const requesterProfile = requester && { ...requester, verified: state.verified.includes(requester.id) };
    if (type === 'approveJoin' && !eligible(requesterProfile, topic))
      throw new Error('This account does not meet the conversation restrictions.');
    const next = resolveJoinRequest(topic, request.id, type === 'approveJoin', now);
    return { ...state, topics: state.topics.map(t => t.id === topicId ? next : t), revision: state.revision + 1 };
  }
  if (type === 'join') {
    if (!position || !visibleTopics([topic], current, position, now).length) throw new Error('Conversation is outside your current access.');
    if (topic.removed?.includes(actor)) throw new Error('You cannot rejoin or request access to this conversation again.');
    if (distance(position, topic.point) > INTERNET_RADIUS_METERS)
      throw new Error('You are outside 1 km. Send a join request for admin approval.');
  } else if (!topic.members.includes(actor)) throw new Error('Join the conversation first.');
  let next = topic;
  if (type === 'join') next = join(topic, actor);
  else if (type === 'leave') next = removeMember(topic, actor);
  else if (type === 'send') {
    requireRules();
    if (state.restrictedUsers?.[actor]) throw new Error('This account cannot post while a moderation restriction is active.');
    const text = String(data.text || '').trim();
    const voice = isVoiceId(data.voiceId);
    const image = isImageId(data.imageId);
    if (data.imageId && !image) throw new Error('Image format is unavailable.');
    if (voice && (image || text)) throw new Error('Send a voice note separately.');
    if (!voice && !image && (!text || text.length > 1000)) throw new Error('Enter a message of up to 1000 characters.');
    if (image && text.length > 1000) throw new Error('Image captions must be under 1000 characters.');
    const filter = inspectTextContent(text, { scope: topic.kind === 'dm' ? 'private' : 'public' });
    if (!filter.allowed) throw new Error(filter.message);
    if (topic.kind !== 'dm' && topic.admin !== actor && containsAllMention(text))
      throw new Error('Only the conversation admin can mention everyone.');
    const replyTo = data.replyTo ? String(data.replyTo) : null;
    if (replyTo && !topic.messages.some(message => message.id === replyTo))
      throw new Error('The message you are replying to is no longer available.');
    const mentionIds = mentionTargets(topic, text, replyTo, actor);
    const id = String(data.id || randomId());
    if (!topic.messages.some(m => m.id === id))
      next = { ...topic, updatedAt: now, messages: [...topic.messages, { id, author: actor,
        ...(voice ? { uri: '/voice/' + data.voiceId } : {}),
        ...(image ? { imageId: data.imageId } : {}), ...(text ? { text } : {}), ...(replyTo ? { replyTo } : {}),
        ...(mentionIds.length ? { mentionIds } : {}), createdAt: now }] };
  } else if (type === 'deleteMessage') {
    const id = String(data.id || '');
    const message = topic.messages.find(item => item.id === id);
    if (!message) return state;
    if (message.author !== actor && (topic.kind === 'dm' || topic.admin !== actor)) throw new Error('You can only delete your own messages.');
    next = { ...topic, updatedAt: now, messages: topic.messages.filter(item => item.id !== id) };
  } else if (type === 'react') {
    requireRules();
    if (state.restrictedUsers?.[actor]) throw new Error('This account cannot post while a moderation restriction is active.');
    const id = String(data.id || '');
    const emoji = String(data.emoji || '');
    if (!topic.messages.some(item => item.id === id)) throw new Error('This message is no longer available.');
    if (!isEmojiReaction(emoji)) throw new Error('Choose a valid emoji reaction.');
    next = reactToMessage(topic, id, actor, emoji, now);
  } else if (type === 'remove' || type === 'add') {
    if (topic.admin !== actor || data.id === actor) throw new Error('Only the admin can manage members.');
    const target = PEOPLE.find(p => p.id === data.id);
    if (type === 'remove') next = removeMember(topic, data.id, true);
    else {
      if (!target || !eligible({ ...target, verified: state.verified.includes(target.id) }, topic)) throw new Error('Member is not eligible.');
      next = join(topic, target.id, true);
    }
  } else if (type === 'extend') {
    if (topic.deleteRequest) throw new Error('A deletion vote must resolve before the conversation can be extended.');
    if (topic.admin !== actor || (topic.expiresAt - now > VOTE_TIME && !topic.ballot)) throw new Error('Extension is unavailable.');
    next = { ...extend(topic, now), lastResult: { outcome: 'continued', source: 'Admin continuation', continue: 0, close: 0 } };
  } else if (type === 'deleteConversation') {
    if (topic.admin !== actor) throw new Error('Only the conversation admin can schedule its deletion.');
    if (topic.deleteRequest) throw new Error('Conversation deletion is already scheduled.');
    if (topic.ballot) throw new Error('Wait for the current conversation vote to finish first.');
    next = requestDeletion(topic, now);
  } else if (type === 'startKeepOpenVote') {
    if (!topic.deleteRequest) throw new Error('This conversation is not scheduled for deletion.');
    if (topic.ballot) throw new Error('The keep-open vote has already started.');
    if (now >= topic.deleteRequest.deleteAt) throw new Error('The deletion deadline has passed.');
    next = startKeepOpenVote(topic, now);
  } else if (type === 'startBallot') {
    if (topic.deleteRequest) throw new Error('Use the keep-open vote while deletion is scheduled.');
    next = startBallot(topic, now);
  }
  else if (type === 'vote') next = castVote(topic, actor, data.choice, now);
  else throw new Error('Unknown action.');
  return next === topic ? state : { ...state, topics: state.topics.map(t => t.id === topicId ? next : t), revision: state.revision + 1 };
}

module.exports = { initialState, advanceState, applyAction, deleteAccountData, RULES_VERSION, DEMO_MODERATORS };
