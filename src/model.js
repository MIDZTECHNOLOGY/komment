const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const VOTE_TIME = 10 * 60 * 1000;
const INTERNET_RADIUS_METERS = 1000;
const NEARBY_RADIUS_METERS = INTERNET_RADIUS_METERS;
const CREATE_RADIUS_METERS = INTERNET_RADIUS_METERS;
const BLUETOOTH_RADIUS_METERS = 10;
const CAMPUS = { latitude: 6.5158, longitude: 3.3903 };
const CATEGORIES = ['Education', 'Technology', 'Sports', 'Entertainment', 'Relationships', 'Campus life'];
const TAGS = ['Study', 'Events', 'Music', 'Health', 'Adult', 'Politics'];
const EMOJI_REACTION_PATTERN = /^(?:\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*|\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3)$/u;
const PEOPLE = [
  { id: 'a', label: 'Demo account A', age: 22, audience: 'Women', verified: true },
  { id: 'b', label: 'Demo account B', age: 21, audience: 'Men', verified: true },
  { id: 'c', label: 'Demo account C', age: 19, audience: 'Women', verified: false },
];

function distance(a, b) {
  const rad = n => n * Math.PI / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) *
    Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

// Illustrative rules for the prototype. Production needs contextual review.
function classify(topic, tags = [], audience = 'Everyone') {
  const content = [topic, ...tags].join(' ').toLowerCase();
  const adult = /\b(adult|explicit|sexual|sex|nsfw)\b|18\+/.test(content);
  const detected = /\b(women|women's|female)\s*(only|restricted)\b/.test(content) ? 'Women' :
    /\b(men|men's|male)\s*(only|restricted)\b/.test(content) ? 'Men' : audience;
  return { rating: adult ? 'Adult' : 'PG', audience: detected };
}

function eligible(person, topic) {
  if (topic.rating === 'Adult' && (!person || !person.verified || !Number.isFinite(person.age) || person.age < 18)) return false;
  if (topic.audience !== 'Everyone' && (!person || !person.verified || person.audience !== topic.audience)) return false;
  return true;
}

function seed(now = Date.now()) {
  const make = (id, title, category, point, members, lines, placeId, ageMinutes, authors = []) => ({
    id, title, category, tags: [], rating: 'PG', audience: 'Everyone', point, placeId,
    members, admin: members[0], cycle: 0, expiresAt: now + DAY - ageMinutes * 60000,
    ballot: null, ballotUsed: false, closed: false,
    updatedAt: now - ageMinutes * 60000,
    messages: lines.map((text, i) => ({
      id: id + '-m' + i, author: authors[i] || members[i % members.length], text,
      createdAt: now - (ageMinutes + lines.length - i) * 60000,
    })),
  });
  return [
    make('library', 'Student Transport Discussion', 'Campus life',
      { latitude: 6.51584, longitude: 3.39032 }, ['a', 'b', 'c', 'u4', 'u5', 'u6', 'u7', 'u8'],
      ['Is the 4pm shuttle still running this week?', 'Still waiting at the gate. No sign of it yet.'], 'library', 1, ['c', 'u8']),
    make('hot-gist', 'Campus Hot Gist', 'Campus life',
      { latitude: 6.51635, longitude: 3.38915 }, ['a', 'b', 'c', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9', 'u10', 'u11'],
      ['Hot gist by the north gate: the shuttle queue is building up.', 'Two buses just arrived; the line is moving now.', 'Anyone still waiting? Share a live update here.'],
      'hot-gist', 0, ['c', 'u8', 'u11']),
    make('campus', 'Late Night Food Runs', 'Campus life',
      { latitude: 6.51584, longitude: 3.39032 }, ['b', 'a'],
      ['Who is selling jollof near the bus stop today?'], 'library', 8),
    make('sports', 'Evening football plans', 'Sports',
      { latitude: 6.5191, longitude: 3.3931 }, ['b', 'c'],
      ['Is anyone up for a game this evening?'], 'sports', 4),
    make('tech', 'Building student apps', 'Technology',
      { latitude: 6.5138, longitude: 3.3883 }, ['a', 'c'],
      ['Share your project ideas here.'], 'tech', 12),
  ];
}

function visibleTopics(topics, person, position, now) {
  return topics.filter(t => t.kind !== 'dm' && !t.closed && (t.expiresAt > now || (t.ballot && t.ballot.endsAt > now)) &&
    eligible(person, t) && (person || (t.rating === 'PG' && t.audience === 'Everyone')));
}

function groupPlaces(topics) {
  const groups = new Map();
  for (const t of topics) {
    const group = groups.get(t.placeId) || [];
    group.push(t);
    groups.set(t.placeId, group);
  }
  return [...groups.entries()].map(([id, items]) => {
    items.sort((a, b) => b.updatedAt - a.updatedAt);
    return { id, topics: items, latest: items[0], point: items[0].point };
  });
}

function join(t, id, invited = false) {
  if (t.members.includes(id) || (t.removed || []).includes(id) && !invited) return t;
  return { ...t, members: [...t.members, id], removed: (t.removed || []).filter(x => x !== id) };
}

function requestJoin(t, person, location, id, now = Date.now()) {
  // A declined or admin-removed participant cannot submit another request.
  if ((t.removed || []).includes(person.id)) return t;
  const requests = t.joinRequests || [];
  if (requests.some(request => request.actor === person.id && request.status === 'pending')) return t;
  return { ...t, updatedAt: now, joinRequests: [...requests, {
    id, actor: person.id, age: Number.isFinite(person.age) ? person.age : null,
    location: { latitude: location.latitude, longitude: location.longitude },
    requestedAt: now, status: 'pending',
  }] };
}

function createDmRequest(actor, recipient, id, text, now = Date.now()) {
  const requestText = String(text || '').trim();
  return { id, kind: 'dm', title: 'Private message', category: 'Direct message', tags: [], rating: 'PG', audience: 'Everyone',
    point: CAMPUS, placeId: id, requester: actor, recipient, dmStatus: 'pending', members: [], admin: recipient,
    cycle: 0, expiresAt: Number.MAX_SAFE_INTEGER, ballot: null, ballotUsed: false, closed: false,
    updatedAt: now, messages: requestText ? [{ id: id + '-request-message', author: actor, text: requestText, createdAt: now }] : [],
    joinRequests: [] };
}

function resolveDmRequest(t, actor, accepted, now = Date.now()) {
  if (t.kind !== 'dm' || t.dmStatus !== 'pending' || t.recipient !== actor) return t;
  return { ...t, dmStatus: accepted ? 'active' : 'declined',
    members: accepted ? [...new Set([t.requester, t.recipient])] : t.members, updatedAt: now };
}

function reactToMessage(t, messageId, actor, emoji, now = Date.now()) {
  const message = (t.messages || []).find(item => item.id === messageId);
  if (!message || !t.members.includes(actor)) return t;
  const reactions = { ...(message.reactions || {}) };
  if (reactions[actor] === emoji) delete reactions[actor];
  else reactions[actor] = emoji;
  return { ...t, updatedAt: now, messages: t.messages.map(item => item.id === messageId
    ? { ...item, reactions } : item) };
}

function isEmojiReaction(value) {
  return typeof value === 'string' && value.length <= 64 && EMOJI_REACTION_PATTERN.test(value);
}

function resolveJoinRequest(t, id, approved, now = Date.now()) {
  const request = (t.joinRequests || []).find(item => item.id === id && item.status === 'pending');
  if (!request) return t;
  const updated = approved ? join(t, request.actor, true) : t;
  return { ...updated, updatedAt: now,
    removed: approved ? (updated.removed || []) : [...new Set([...(updated.removed || []), request.actor])],
    joinRequests: (t.joinRequests || []).map(item => item.id === id
    ? { ...item, status: approved ? 'approved' : 'denied', resolvedAt: now } : item) };
}

function removeMember(t, id, block = false) {
  const members = t.members.filter(m => m !== id);
  const votes = { ...(t.ballot?.votes || {}) };
  delete votes[id];
  return { ...t, members, admin: t.admin === id ? (members[0] || null) : t.admin,
    removed: block ? [...new Set([...(t.removed || []), id])] : (t.removed || []),
    ballot: t.ballot ? { ...t.ballot, votes } : null,
    closed: t.closed || members.length === 0 };
}

function extend(t, now) {
  return { ...t, expiresAt: Math.max(t.expiresAt, now) + DAY, cycle: t.cycle + 1,
    ballot: null, ballotUsed: false };
}

function startBallot(t, now, automatic = false) {
  if (t.closed || t.ballotUsed) return t;
  return { ...t, lastResult: null, ballotUsed: true, ballot: { endsAt: now + VOTE_TIME, votes: {}, automatic } };
}

function requestDeletion(t, now) {
  if (t.closed || t.deleteRequest || t.ballot) return t;
  return { ...t, updatedAt: now, deleteRequest: { requestedAt: now, deleteAt: now + VOTE_TIME }, ballot: null };
}

function startKeepOpenVote(t, now) {
  if (t.closed || !t.deleteRequest || t.ballot || now >= t.deleteRequest.deleteAt) return t;
  return { ...t, updatedAt: now, lastResult: null,
    ballot: { endsAt: t.deleteRequest.deleteAt, votes: {}, automatic: false, purpose: 'keepConversation' } };
}

function castVote(t, id, choice, now) {
  if (!t.ballot || now >= t.ballot.endsAt || !t.members.includes(id) ||
    Object.hasOwn(t.ballot.votes, id) ||
    (t.ballot.automatic && t.admin === id) ||
    !['continue', 'close'].includes(choice)) return t;
  return { ...t, ballot: { ...t.ballot, votes: { ...t.ballot.votes, [id]: choice } } };
}

function tick(t, now) {
  if (t.deleteRequest && now >= t.deleteRequest.deleteAt) {
    const votes = t.ballot?.purpose === 'keepConversation' ? Object.values(t.ballot.votes) : [];
    const keep = votes.filter(v => v === 'continue').length;
    const close = votes.filter(v => v === 'close').length;
    if (t.ballot?.purpose === 'keepConversation' && keep > close) {
      return { ...extend(t, now), deleteRequest: null, updatedAt: now,
        lastResult: { source: 'Deletion vote', outcome: 'continued', continue: keep, close } };
    }
    return null;
  }
  if (t.closed) return t;
  if (t.ballot && now >= t.ballot.endsAt) {
    const votes = Object.values(t.ballot.votes);
    const yes = votes.filter(v => v === 'continue').length;
    const no = votes.filter(v => v === 'close').length;
    const result = { source: 'Community vote', continue: yes, close: no };
    if (no > yes) return { ...t, ballot: null, closed: true, lastResult: { ...result, outcome: 'closed' } };
    if (yes > no) return { ...extend(t, now), lastResult: { ...result, outcome: 'continued' } };
    t = { ...t, ballot: null, lastResult: { ...result, outcome: 'tie' } };
  }
  if (now >= t.expiresAt && !t.ballot) return { ...t, closed: true };
  if (!t.ballotUsed && t.expiresAt - now <= VOTE_TIME && now < t.expiresAt)
    return startBallot(t, now, true);
  return t;
}

module.exports = { DAY, VOTE_TIME, INTERNET_RADIUS_METERS, NEARBY_RADIUS_METERS, CREATE_RADIUS_METERS, BLUETOOTH_RADIUS_METERS, CAMPUS, CATEGORIES, TAGS, PEOPLE, distance, classify,
  eligible, seed, visibleTopics, groupPlaces, join, requestJoin, createDmRequest, resolveDmRequest, reactToMessage, isEmojiReaction, resolveJoinRequest, removeMember, extend, startBallot, requestDeletion, startKeepOpenVote, castVote, tick };
