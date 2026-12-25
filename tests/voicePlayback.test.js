const test = require('node:test');
const assert = require('node:assert/strict');
const { resumeVoiceNote } = require('../src/voicePlayback');

test('a paused note resumes without resetting its position', async () => {
  const calls = [];
  const player = { seekTo: async () => calls.push('seek'), play: () => calls.push('play') };
  await resumeVoiceNote(player, { currentTime: 2, duration: 10 }, () => true);
  assert.deepEqual(calls, ['play']);
});

test('a finished note seeks before replaying', async () => {
  const calls = [];
  const player = { seekTo: async n => calls.push('seek ' + n), play: () => calls.push('play') };
  await resumeVoiceNote(player, { currentTime: 10, duration: 10 }, () => true);
  assert.deepEqual(calls, ['seek 0', 'play']);
});

test('navigation during a seek prevents playback on a released player', async () => {
  let finishSeek, mounted = true, played = false;
  const player = { seekTo: () => new Promise(resolve => { finishSeek = resolve; }), play: () => { played = true; } };
  const operation = resumeVoiceNote(player, { didJustFinish: true }, () => mounted);
  mounted = false;
  finishSeek();
  await operation;
  assert.equal(played, false);
});
