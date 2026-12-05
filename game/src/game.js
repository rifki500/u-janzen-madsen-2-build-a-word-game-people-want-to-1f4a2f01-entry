// Game state: screens, rounds, score, hints, undo and the clock. Rendering
// lives in render.js; this file only decides what is true and what happens
// when the player acts. No DOM in here, so the rules can be tested headless.
import { pickPair, TOTAL_ROUNDS } from './words.js';
import { weave, threadStatus, threadLetters, isSolved, THREAD_RED, THREAD_BLUE } from './tangle.js';
import { makeRng } from './rng.js';

export const ROUND_SECONDS = 90;
export const HINTS_PER_ROUND = 2;
export const HINT_COST = 25;
export const ROUND_BASE_POINTS = 100;
export const TIME_BONUS_PER_SECOND = 2;
export const STREAK_BONUS = 25;

export function newGame(seed) {
  return {
    screen: 'title', // title | playing | roundEnd | gameEnd
    seed,
    rng: makeRng(seed),
    round: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    roundsSolved: 0,
    hintsUsedTotal: 0,
    words: null, // [wordA, wordB] of the current round
    tiles: [],
    assignment: {}, // tile id -> THREAD_RED | THREAD_BLUE
    activeThread: THREAD_RED,
    hintsLeft: HINTS_PER_ROUND,
    hintsUsedThisRound: 0,
    timeLeft: ROUND_SECONDS,
    history: [], // stack of { tileId, from } for undo; from is null when unassigned
    roundResult: null, // { solved, words, points, reason } shown on roundEnd
    solvedWords: [], // [wordA, wordB] pairs solved this game, for the end screen
    muted: false,
  };
}

export function startGame(state) {
  state.screen = 'playing';
  state.round = 0;
  state.score = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.roundsSolved = 0;
  state.hintsUsedTotal = 0;
  state.solvedWords = [];
  startRound(state);
}

export function startRound(state) {
  const used = new Set(state.solvedWords.map(([a, b]) => `${a}|${b}`));
  state.words = pickPair(state.round, used, state.rng);
  state.tiles = weave(state.words[0], state.words[1], state.rng);
  state.assignment = {};
  state.activeThread = THREAD_RED;
  state.hintsLeft = HINTS_PER_ROUND;
  state.hintsUsedThisRound = 0;
  state.timeLeft = ROUND_SECONDS;
  state.history = [];
  state.roundResult = null;
  state.screen = 'playing';
}

// Assign a tile to a thread (or pull it back to the tangle when thread is
// null). Returns 'full' when the thread already holds as many letters as its
// hidden word (a longer thread could never spell it), false when the move is
// not allowed in the current screen, true when placed.
export function placeTile(state, tileId, thread) {
  if (state.screen !== 'playing') return false;
  const tile = state.tiles[tileId];
  if (!tile) return false;
  const from = state.assignment[tileId] ?? null;
  if (from === thread) return false; // no-op
  if (thread !== null) {
    const held = threadLetters(state.tiles, state.assignment, thread).length;
    if (held >= state.words[thread].length) return 'full';
  }
  state.history.push({ tileId, from });
  if (thread === null) delete state.assignment[tileId];
  else state.assignment[tileId] = thread;
  if (isSolved(state.tiles, state.assignment, state.words[0], state.words[1])) {
    solveRound(state);
  }
  return true;
}

// The tile under the cursor goes to the active thread; a tile already in a
// thread comes back to the tangle.
export function tapTile(state, tileId) {
  const current = state.assignment[tileId] ?? null;
  if (current !== null) return placeTile(state, tileId, null);
  return placeTile(state, tileId, state.activeThread);
}

export function undo(state) {
  if (state.screen !== 'playing') return false;
  const last = state.history.pop();
  if (!last) return false;
  if (last.from === null) delete state.assignment[last.tileId];
  else state.assignment[last.tileId] = last.from;
  return true;
}

// A hint pulls one unassigned letter onto its correct thread. Costs points
// and breaks the no-hint streak bonus for the round.
export function useHint(state) {
  if (state.screen !== 'playing' || state.hintsLeft <= 0) return null;
  const free = state.tiles.filter((t) => !(t.id in state.assignment));
  if (free.length === 0) return null;
  const tile = free[Math.floor(state.rng() * free.length)];
  state.hintsLeft--;
  state.hintsUsedThisRound++;
  state.hintsUsedTotal++;
  state.score = Math.max(0, state.score - HINT_COST);
  placeTile(state, tile.id, tile.word);
  return tile;
}

export function setActiveThread(state, thread) {
  state.activeThread = thread;
}

// One second of clock. Returns 'timeout' when the round runs out.
export function tick(state) {
  if (state.screen !== 'playing') return null;
  state.timeLeft--;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    timeOutRound(state);
    return 'timeout';
  }
  return null;
}

function solveRound(state) {
  const timeBonus = state.timeLeft * TIME_BONUS_PER_SECOND;
  const streakBonus = state.hintsUsedThisRound === 0 ? state.streak * STREAK_BONUS : 0;
  const points = ROUND_BASE_POINTS + timeBonus + streakBonus;
  state.score += points;
  state.roundsSolved++;
  if (state.hintsUsedThisRound === 0) {
    state.streak++;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
  } else {
    state.streak = 0;
  }
  state.solvedWords.push([state.words[0], state.words[1]]);
  state.roundResult = {
    solved: true,
    words: state.words,
    points,
    timeBonus,
    streakBonus,
    reason: `Both threads spell real words — ${state.words[0]} and ${state.words[1]}.`,
  };
  state.screen = 'roundEnd';
}

function timeOutRound(state) {
  state.streak = 0;
  state.roundResult = {
    solved: false,
    words: state.words,
    points: 0,
    timeBonus: 0,
    streakBonus: 0,
    reason: `Time ran out. The tangle was ${state.words[0]} and ${state.words[1]}.`,
  };
  state.screen = 'roundEnd';
}

export function nextRound(state) {
  if (state.screen !== 'roundEnd') return;
  if (state.round + 1 >= TOTAL_ROUNDS) {
    state.screen = 'gameEnd';
    return;
  }
  state.round++;
  startRound(state);
}

// Feedback for one thread, for the render layer.
export function threadView(state, thread) {
  const [a, b] = state.words;
  const letters = threadLetters(state.tiles, state.assignment, thread);
  return { letters, status: threadStatus(letters, a, b), filled: letters.length };
}

export { THREAD_RED, THREAD_BLUE };
