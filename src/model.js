const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const VOTE_TIME = 10 * 60 * 1000;
const CAMPUS = { latitude: 6.5158, longitude: 3.3903 };
const CATEGORIES = ['Education', 'Technology', 'Sports', 'Entertainment', 'Relationships', 'Campus life'];
const TAGS = ['Study', 'Events', 'Music', 'Health', 'Adult', 'Politics'];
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
  if (topic.rating === 'Adult' && (!person || !person.verified || person.age < 18)) return false;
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
  return topics.filter(t => !t.closed && (t.expiresAt > now || (t.ballot && t.ballot.endsAt > now)) &&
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

function castVote(t, id, choice, now) {
  if (!t.ballot || now >= t.ballot.endsAt || !t.members.includes(id) ||
    (t.ballot.automatic && t.admin === id) ||
    !['continue', 'close'].includes(choice)) return t;
  return { ...t, ballot: { ...t.ballot, votes: { ...t.ballot.votes, [id]: choice } } };
}

function tick(t, now) {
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

module.exports = { DAY, VOTE_TIME, CAMPUS, CATEGORIES, TAGS, PEOPLE, distance, classify,
  eligible, seed, visibleTopics, groupPlaces, join, removeMember, extend, startBallot, castVote, tick };
