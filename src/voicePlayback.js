let activePlayer = null;
let playGeneration = 0;

function pauseVoiceNote(player) {
  if (activePlayer !== player) return;
  activePlayer = null;
  playGeneration += 1;
  try { player.pause(); } catch {}
}

function releaseVoiceNote(player) {
  if (activePlayer === player) {
    activePlayer = null;
    playGeneration += 1;
  }
}

async function playVoiceNote(player, status, isCurrent) {
  if (!isCurrent()) return;
  const previous = activePlayer;
  const generation = ++playGeneration;
  activePlayer = player;
  if (previous && previous !== player) {
    try { previous.pause(); } catch {}
  }
  const finished = status.didJustFinish ||
    (status.duration > 0 && status.currentTime >= status.duration - 0.05);
  try {
    if (finished) await player.seekTo(0);
    if (isCurrent() && activePlayer === player && playGeneration === generation) player.play();
  } catch (error) {
    if (activePlayer === player && playGeneration === generation) {
      activePlayer = null;
      playGeneration += 1;
    }
    throw error;
  }
}

module.exports = { playVoiceNote, pauseVoiceNote, releaseVoiceNote };
