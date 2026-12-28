const readline = require('node:readline');
const { CAMPUS, distance } = require('../src/model');
const { randomId } = require('../src/syncIds');

async function peerRequest(base, action) {
  const response = await fetch(base + (action ? '/actions' : '/state'), {
    method: action ? 'POST' : 'GET',
    headers: action ? { 'Content-Type': 'application/json' } : undefined,
    body: action ? JSON.stringify(action) : undefined,
    signal: AbortSignal.timeout(7000),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Demo service request failed.');
  return body;
}

function listConversations(state) {
  return state.topics.filter(t => !t.closed).sort((a, b) => b.updatedAt - a.updatedAt);
}

async function main() {
  const base = (process.env.KOMMENT_DEMO_URL || 'http://127.0.0.1:' + (process.env.PORT || 3001)).replace(/\/+$/, '');
  const outsideBoundary = process.argv.includes('--outside-boundary');
  const position = outsideBoundary
    ? { latitude: CAMPUS.latitude, longitude: CAMPUS.longitude + 0.011 }
    : CAMPUS;
  let state;
  try { state = await peerRequest(base); }
  catch { console.error('Cannot reach the demo service. Start npm.cmd run dev:sync in the first terminal.'); process.exitCode = 1; return; }
  const topics = listConversations(state);
  if (!topics.length) { console.log('Create a conversation on your phone, then run this command again.'); return; }
  console.log(outsideBoundary
    ? 'Demo Account B · simulated position about 1.2 km outside the 1 km internet radius · choose a conversation'
    : 'Demo Account B · simulated position at the UNILAG demo point · choose a conversation');
  topics.forEach((t, i) => {
    const title = t.title === '10 m boundary test'
      ? '1 km internet boundary test (saved legacy title)' : t.title;
    const membership = t.members.includes('b')
      ? (outsideBoundary ? ' · Account B is already a member; reset with /leave' : ' · already a member')
      : ' · about ' + Math.round(distance(position, t.point)) + ' m away';
    console.log((i + 1) + '. ' + title + membership);
  });
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.question('Conversation number: ', async answer => {
    const index = Number(answer) - 1;
    if (!Number.isInteger(index) || !topics[index]) { console.log('Invalid selection. Run the command again.'); rl.close(); return; }
    const topicId = topics[index].id;
    const selectedTopic = topics[index];
    let joined = selectedTopic.members.includes('b');
    let requestId = null;
    if (joined) {
      if (outsideBoundary) {
        console.log('Account B already belongs to this conversation. Type /leave to reset the test, or /quit to cancel.');
        rl.on('line', async command => {
          if (command.trim() === '/leave') {
            try {
              await peerRequest(base, { type: 'leave', actor: 'b', topicId });
              console.log('Account B left. Run this command again with --outside-boundary to request to join from 1.2 km away.');
            } catch (error) { console.error('Could not leave: ' + error.message); }
            rl.close();
          } else if (command.trim() === '/quit') rl.close();
          else console.log('Type /leave or /quit.');
        });
        return;
      }
      console.log('Account B already has permission for this conversation.');
    } else if (outsideBoundary) {
      const existing = (selectedTopic.joinRequests || []).find(request => request.actor === 'b' && request.status === 'pending');
      if (existing) requestId = existing.id;
      else {
        requestId = 'join-' + randomId();
        try {
          state = await peerRequest(base, { type: 'requestJoin', actor: 'b', topicId, position, data: { id: requestId } });
        } catch (error) { console.error(error.message); rl.close(); return; }
      }
      console.log('Join request sent. Waiting for the conversation admin to review it on the phone.');
    } else {
      try {
        state = await peerRequest(base, { type: 'join', actor: 'b', topicId, position });
      } catch (error) { console.error(error.message); rl.close(); return; }
      joined = true;
    }
    const seen = new Set(state.topics.find(t => t.id === topicId).messages.map(m => m.id));
    let lastAdmin = state.topics.find(t => t.id === topicId).admin;
    console.log(joined
      ? 'Joined as Account B. Type a message, /replay-voice, /vote keep, /vote delete, /leave, or /quit.'
      : 'After approval, type a message, /replay-voice, /vote keep, /vote delete, /leave, or /quit.');
    let polling = false, busy = false, closed = false;
    const poll = async () => {
      if (polling || closed) return;
      polling = true;
      try {
        const snapshot = await peerRequest(base);
        const topic = snapshot.topics.find(t => t.id === topicId);
        if (!topic || topic.closed) { console.log('\nConversation closed.'); rl.close(); return; }
        if (topic.admin !== lastAdmin) {
          lastAdmin = topic.admin;
          console.log('\nAdmin changed. Current admin: ' + (topic.admin === 'b' ? 'Account B' : 'User ' + (topic.members.indexOf(topic.admin) + 1)));
        }
        if (!joined && topic.members.includes('b')) {
          joined = true;
          console.log('\nAdmin approved the request. Account B can send messages now.');
        }
        if (!joined && requestId) {
          const request = (topic.joinRequests || []).find(item => item.id === requestId);
          if (request?.status === 'denied') { console.log('\nThe admin declined the join request.'); rl.close(); return; }
        }
        for (const message of topic.messages) {
          if (!seen.has(message.id)) {
            seen.add(message.id);
            const body = message.uri ? '[Voice note received]'
              : message.imageId ? '[Image received]' : message.text;
            console.log('\n' + (message.author === 'b' ? 'Account B' : 'User ' + (topic.members.indexOf(message.author) + 1)) + ': ' + body);
          }
        }
      } catch { console.log('\nDemo service temporarily unavailable.'); }
      finally { polling = false; }
    };
    const timer = setInterval(poll, 3000);
    rl.on('close', () => { closed = true; clearInterval(timer); });
    rl.on('line', async line => {
      const text = line.trim();
      if (text === '/quit') { rl.close(); return; }
      if (text === '/vote keep' || text === '/vote delete') {
        if (!joined) { console.log('Account B must join before voting.'); return; }
        try {
          const snapshot = await peerRequest(base);
          const currentTopic = snapshot.topics.find(t => t.id === topicId);
          if (currentTopic?.ballot?.purpose !== 'keepConversation') {
            console.log('No keep-open vote is active. Ask a participant to start it in the app.');
            return;
          }
          const choice = text === '/vote keep' ? 'continue' : 'close';
          await peerRequest(base, { type: 'vote', actor: 'b', topicId, data: { choice } });
          console.log('Account B voted to ' + (choice === 'continue' ? 'keep the conversation open.' : 'delete the conversation.'));
        } catch (error) { console.error('Could not vote: ' + error.message); }
        return;
      }
      if (text === '/leave') {
        if (!joined) { console.log('Account B has not joined this conversation.'); return; }
        try {
          await peerRequest(base, { type: 'leave', actor: 'b', topicId });
          console.log('Account B left the conversation. You can run the outside-boundary test again.');
        } catch (error) { console.error('Could not leave: ' + error.message); }
        rl.close();
        return;
      }
      if (!text || busy) return;
      if (!joined) { console.log('Wait for the admin to approve the join request first.'); return; }
      busy = true;
      const id = 'msg-' + randomId();
      try {
        let data = { id, text };
        if (text === '/replay-voice') {
          const snapshot = await peerRequest(base);
          const voice = snapshot.topics.find(t => t.id === topicId)?.messages.filter(m => m.uri?.startsWith('/voice/')).at(-1);
          if (!voice) { console.log('Record a voice note on the phone first.'); return; }
          data = { id, voiceId: voice.uri.slice('/voice/'.length) };
        }
        await peerRequest(base, { type: 'send', actor: 'b', topicId, data });
        seen.add(id);
        console.log('Sent to phone.');
      } catch (error) { console.error('Could not send: ' + error.message); }
      finally { busy = false; }
    });
  });
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { peerRequest, listConversations };
