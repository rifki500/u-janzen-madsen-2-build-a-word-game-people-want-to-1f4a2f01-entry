// Boot and wiring: owns the one game state, the clock, and every input.
// Clicks are handled by delegation on #app (the render layer rebuilds the
// DOM on each move, so listeners live on the container, never on the tiles).
import { newGame, startGame, startRound, tapTile, setActiveThread, undo, useHint, tick, nextRound, THREAD_RED, THREAD_BLUE } from './game.js';
import { render, updateTimer, flashThread } from './render.js';
import { applyShot } from './shots.js';
import { sounds } from './sound.js';
import { randomSeed } from './rng.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || String(randomSeed()));
let state = applyShot(newGame(seed), params);
let timerId = null;

function startClock() {
  stopClock();
  timerId = setInterval(() => {
    if (state.screen !== 'playing') return;
    const result = tick(state);
    if (result === 'timeout') {
      sounds.timeout();
      stopClock();
      render(state);
      return;
    }
    updateTimer(state);
  }, 1000);
}

function stopClock() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function handleAction(action, el) {
  if (action === 'start') {
    sounds.click();
    startGame(state);
    render(state);
    startClock();
  } else if (action === 'next') {
    sounds.click();
    nextRound(state);
    render(state);
    if (state.screen === 'playing') startClock();
  } else if (action === 'again') {
    sounds.click();
    state = newGame(randomSeed());
    render(state);
  } else if (action === 'hint') {
    const tile = useHint(state);
    if (tile) {
      sounds.word();
      render(state);
    }
  } else if (action === 'undo') {
    if (undo(state)) {
      sounds.back();
      render(state);
    }
  } else if (action === 'reset') {
    sounds.click();
    startRound(state); // re-deal the same round number with fresh tiles
    render(state);
  } else if (action === 'mute') {
    sounds.enabled = !sounds.enabled;
    state.muted = !sounds.enabled;
    render(state);
  }
}

document.getElementById('app').addEventListener('click', (event) => {
  const tileEl = event.target.closest('[data-tile]');
  if (tileEl) {
    const tileId = Number(tileEl.dataset.tile);
    const wasAssigned = state.assignment[tileId] !== undefined;
    const result = tapTile(state, tileId);
    if (result === 'full') {
      sounds.broken();
      flashThread(state.activeThread, 'That thread is full — its word is shorter.');
      return;
    }
    if (result) {
      if (state.screen === 'roundEnd') sounds.solve();
      else if (wasAssigned) sounds.back();
      else sounds.tap();
    }
    render(state);
    return;
  }
  const threadEl = event.target.closest('[data-thread-select]');
  if (threadEl) {
    const thread = Number(threadEl.dataset.threadSelect);
    if (thread !== state.activeThread) {
      setActiveThread(state, thread);
      sounds.click();
      render(state);
    }
    return;
  }
  const actionEl = event.target.closest('[data-action]');
  if (actionEl) handleAction(actionEl.dataset.action, actionEl);
});

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (state.screen === 'title' && (key === 'enter' || key === ' ')) {
    event.preventDefault();
    handleAction('start');
    return;
  }
  if (state.screen === 'roundEnd' && key === 'enter') {
    handleAction('next');
    return;
  }
  if (state.screen === 'gameEnd' && key === 'enter') {
    handleAction('again');
    return;
  }
  if (state.screen !== 'playing') return;
  if (key === '1') {
    setActiveThread(state, THREAD_RED);
    sounds.click();
    render(state);
  } else if (key === '2') {
    setActiveThread(state, THREAD_BLUE);
    sounds.click();
    render(state);
  } else if (key === 'h') {
    handleAction('hint');
  } else if (key === 'u') {
    handleAction('undo');
  } else if (key === 'r') {
    handleAction('reset');
  } else if (key === 'm') {
    handleAction('mute');
  }
});

render(state);
if (state.screen === 'playing') startClock();

// Debug handle for automated play-testing: read-only state plus the real
// actions a player can take. The game never reads this handle itself.
window.TANGLED_DEBUG = {
  state: () => ({
    screen: state.screen,
    round: state.round,
    score: state.score,
    streak: state.streak,
    timeLeft: state.timeLeft,
    words: state.words,
    tiles: state.tiles.map((t) => ({ ch: t.ch, word: t.word, id: t.id })),
    assignment: { ...state.assignment },
    activeThread: state.activeThread,
    hintsLeft: state.hintsLeft,
    roundResult: state.roundResult,
  }),
  tap: (tileId) => tapTile(state, tileId),
  setThread: (thread) => setActiveThread(state, thread),
};
