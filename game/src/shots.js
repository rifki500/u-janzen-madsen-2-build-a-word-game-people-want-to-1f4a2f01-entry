// Deterministic screenshot states, driven by ?shot= and ?seed=.
//   ?shot=start  — the title screen (the cover shot).
//   ?shot=play   — a round in progress: round 3's tangle with the red word
//                  already pulled (green ✓) and the blue word half-built, so
//                  the live feedback is visible at a glance.
//   ?shot=solved — the round-end banner right after an untangle.
//   ?shot=end    — the final results screen of a finished game.
// Every shot is a real render of the app's own code in a real browser; the
// parameters only pick the state, they never draw anything themselves.
import { newGame, startGame, tapTile, setActiveThread, nextRound } from './game.js';
import { THREAD_RED, THREAD_BLUE } from './tangle.js';

// Place every tile of the current round on its own thread — a perfect play.
function solveNow(state) {
  for (const tile of state.tiles) {
    setActiveThread(state, tile.word === 0 ? THREAD_RED : THREAD_BLUE);
    tapTile(state, tile.id);
  }
  return state;
}

export function applyShot(state, params) {
  const shot = params.get('shot');
  if (!shot) return state;
  const seed = Number(params.get('seed') || '7');

  if (shot === 'start') {
    return state; // title screen as-is
  }
  if (shot === 'play') {
    const fresh = newGame(seed);
    startGame(fresh);
    solveNow(fresh); // round 1 solved
    nextRound(fresh);
    solveNow(fresh); // round 2 solved
    nextRound(fresh); // now on round 3 (a 4+4 pair)
    // Pull the whole red word (it turns green) and half the blue word.
    for (const t of fresh.tiles.filter((t) => t.word === 0)) {
      setActiveThread(fresh, THREAD_RED);
      tapTile(fresh, t.id);
    }
    const blueTiles = fresh.tiles.filter((t) => t.word === 1);
    for (const t of blueTiles.slice(0, Math.ceil(blueTiles.length / 2))) {
      setActiveThread(fresh, THREAD_BLUE);
      tapTile(fresh, t.id);
    }
    fresh.timeLeft = 61; // a believable mid-round clock
    return fresh;
  }
  if (shot === 'solved') {
    const fresh = newGame(seed);
    startGame(fresh);
    solveNow(fresh); // round 1 solved -> roundEnd screen
    return fresh;
  }
  if (shot === 'end') {
    // A finished game: solve all eight rounds, then step to the end screen.
    const fresh = newGame(seed);
    startGame(fresh);
    for (let r = 0; r < 8; r++) {
      solveNow(fresh);
      nextRound(fresh);
    }
    return fresh;
  }
  return state;
}
