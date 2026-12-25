const readline = require('node:readline');
const { CAMPUS } = require('../src/model');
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
  let state;
  try { state = await peerRequest(base); }
  catch { console.error('Cannot reach the demo service. Start npm.cmd run dev:sync in the first terminal.'); process.exitCode = 1; return; }
  const topics = listConversations(state);
  if (!topics.length) { console.log('Create a conversation on your phone, then run this command again.'); return; }
  console.log('Demo Account B · choose a conversation');
  topics.forEach((t, i) => console.log((i + 1) + '. ' + t.title));
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.question('Conversation number: ', async answer => {
    const index = Number(answer) - 1;
    if (!Number.isInteger(index) || !topics[index]) { console.log('Invalid selection. Run the command again.'); rl.close(); return; }
    const topicId = topics[index].id;
    try {
      state = await peerRequest(base, { type: 'join', actor: 'b', topicId, position: CAMPUS });
    } catch (error) { console.error(error.message); rl.close(); return; }
    const seen = new Set(state.topics.find(t => t.id === topicId).messages.map(m => m.id));
    console.log('Joined as Account B. Type a message, /replay-voice to echo the latest recording, or /quit to exit.');
    let polling = false, busy = false, closed = false;
    const poll = async () => {
      if (polling || closed) return;
      polling = true;
      try {
        const snapshot = await peerRequest(base);
        const topic = snapshot.topics.find(t => t.id === topicId);
        if (!topic || topic.closed) { console.log('\nConversation closed.'); rl.close(); return; }
        for (const message of topic.messages) {
          if (!seen.has(message.id)) {
            seen.add(message.id);
            console.log('\n' + (message.author === 'b' ? 'Account B' : 'User ' + (topic.members.indexOf(message.author) + 1)) + ': ' +
              (message.uri ? '[Voice note received]' : message.text));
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
      if (!text || busy) return;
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
