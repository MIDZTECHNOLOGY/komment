const { randomId } = require('./syncIds');
const { isVoiceId } = require('./voiceFormats');
const { isImageId } = require('./imageFormats');
const { DAY, VOTE_TIME, PEOPLE, distance, classify, eligible, seed, visibleTopics, join, removeMember, extend, startBallot, castVote, tick } = require('./model');

function initialState(now = Date.now()) {
  return { revision: 0, topics: seed(now), verified: ['a', 'b'] };
}

function advanceState(state, now) {
  const topics = state.topics.map(t => tick(t, now));
  return topics.some((t, i) => t !== state.topics[i])
    ? { ...state, topics, revision: state.revision + 1 } : state;
}

function applyAction(state, action, now = Date.now()) {
  const { type, actor, topicId, data = {}, position } = action || {};
  const person = PEOPLE.find(p => p.id === actor);
  const guest = typeof actor === 'string' && /^guest-[a-z0-9-]+$/.test(actor);
  if (!person && !guest) throw new Error('Choose a demo account.');
  const current = person && { ...person, verified: state.verified.includes(actor) };
  if (type === 'verify') {
    if (!person) throw new Error('Sign in first.');
    return state.verified.includes(actor) ? state : { ...state, verified: [...state.verified, actor], revision: state.revision + 1 };
  }
  if (type === 'create') {
    if (!current) throw new Error('Sign in to create a conversation.');
    const title = String(data.title || '').trim();
    if (!title || title.length > 100 || !Number.isFinite(data.point?.latitude) || !Number.isFinite(data.point?.longitude))
      throw new Error('Enter a topic and a location.');
    const tags = Array.isArray(data.tags) ? data.tags.map(String).slice(0, 12) : [];
    const audience = ['Everyone', 'Women', 'Men'].includes(data.audience) ? data.audience : 'Everyone';
    const classification = classify(title, tags, audience);
    if (!eligible(current, classification)) throw new Error('This demo account cannot publish that audience or rating.');
    const id = String(data.id || randomId());
    if (state.topics.some(t => t.id === id)) return state;
    const place = state.topics.find(t => !t.closed && distance(t.point, data.point) <= 20);
    const topic = { id, title, category: String(data.category || 'Campus life'), tags, ...classification,
      point: place ? place.point : data.point, placeId: place ? place.placeId : id,
      members: [actor], admin: actor, cycle: 0, expiresAt: now + DAY, ballot: null, ballotUsed: false,
      closed: false, updatedAt: now, messages: [] };
    return { ...state, topics: [...state.topics, topic], revision: state.revision + 1 };
  }
  const topic = state.topics.find(t => t.id === topicId);
  if (!topic || topic.closed) throw new Error('Conversation is unavailable.');
  if (type === 'join') {
    if (!position || !visibleTopics([topic], current, position, now).length) throw new Error('Conversation is outside your current access.');
    if (topic.removed?.includes(actor)) throw new Error('The admin must add you again.');
  } else if (!topic.members.includes(actor)) throw new Error('Join the conversation first.');
  let next = topic;
  if (type === 'join') next = join(topic, actor);
  else if (type === 'leave') next = removeMember(topic, actor);
  else if (type === 'send') {
    const text = String(data.text || '').trim();
    const voice = isVoiceId(data.voiceId);
    const image = isImageId(data.imageId);
    if (data.imageId && !image) throw new Error('Image format is unavailable.');
    if (voice && (image || text)) throw new Error('Send a voice note separately.');
    if (!voice && !image && (!text || text.length > 1000)) throw new Error('Enter a message of up to 1000 characters.');
    if (image && text.length > 1000) throw new Error('Image captions must be under 1000 characters.');
    const id = String(data.id || randomId());
    if (!topic.messages.some(m => m.id === id))
      next = { ...topic, updatedAt: now, messages: [...topic.messages, { id, author: actor,
        ...(voice ? { uri: '/voice/' + data.voiceId } : {}),
        ...(image ? { imageId: data.imageId } : {}), ...(text ? { text } : {}), createdAt: now }] };
  } else if (type === 'remove' || type === 'add') {
    if (topic.admin !== actor || data.id === actor) throw new Error('Only the admin can manage members.');
    const target = PEOPLE.find(p => p.id === data.id);
    if (type === 'remove') next = removeMember(topic, data.id, true);
    else {
      if (!target || !eligible({ ...target, verified: state.verified.includes(target.id) }, topic)) throw new Error('Member is not eligible.');
      next = join(topic, target.id, true);
    }
  } else if (type === 'extend') {
    if (topic.admin !== actor || (topic.expiresAt - now > VOTE_TIME && !topic.ballot)) throw new Error('Extension is unavailable.');
    next = { ...extend(topic, now), lastResult: { outcome: 'continued', source: 'Admin continuation', continue: 0, close: 0 } };
  } else if (type === 'startBallot') next = startBallot(topic, now);
  else if (type === 'vote') next = castVote(topic, actor, data.choice, now);
  else throw new Error('Unknown action.');
  return next === topic ? state : { ...state, topics: state.topics.map(t => t.id === topicId ? next : t), revision: state.revision + 1 };
}

module.exports = { initialState, advanceState, applyAction };
