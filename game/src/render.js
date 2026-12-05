// Rendering: turns game state into HTML. One full re-render per move, so
// every screen is always a pure function of state — what you see is what the
// game thinks. The timer bar updates in place each second (updateTimer) so
// the clock does not rebuild the board under the player's mouse.
import { threadView, ROUND_SECONDS, HINTS_PER_ROUND } from './game.js';
import { THREAD_RED, THREAD_BLUE } from './tangle.js';

const $ = (sel) => document.querySelector(sel);

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function bestScore() {
  try {
    return Number(localStorage.getItem('tangled-best') || 0);
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    if (score > bestScore()) localStorage.setItem('tangled-best', String(score));
  } catch {
    // storage unavailable: best score just does not persist
  }
}

function headerHtml(state) {
  return `<header class="topbar">
    <div class="brand">🧶 <b>TANGLED</b> <span class="tagline">unweave the words</span></div>
    <div class="stats">
      <span class="stat">Round <b>${state.round + 1}/8</b></span>
      <span class="stat">Score <b>${state.score}</b></span>
      <span class="stat">Streak <b>🔥 ${state.streak}</b></span>
      <button class="iconbtn" data-action="mute" title="Sound on/off (M)">${state.muted ? '🔇' : '🔊'}</button>
    </div>
  </header>`;
}

function titleHtml(state) {
  const best = bestScore();
  return `${headerHtml(state)}
  <main class="screen title">
    <h1 class="gametitle">🧶 TANGLED</h1>
    <p class="subtitle">Two words, woven into one string. Pull them apart.</p>
    <div class="panels">
      <section class="panel twist">
        <h2>The twist</h2>
        <p>Every round hides <b>two words tangled together</b> — their letters
        shuffled into one string, each word's letters still in order. There is
        no word to guess and no grid to fill: the puzzle is <b>which letter
        belongs to which word</b>.</p>
      </section>
      <section class="panel howto">
        <h2>How to play</h2>
        <ol>
          <li><b>Pick a thread</b> — click the red or blue thread to make it active.</li>
          <li><b>Click letters</b> in the tangle to pull them onto the active thread. Click a placed letter to send it back.</li>
          <li>A thread turns <span class="good">green ✓</span> when it spells a real word, <span class="bad">red ✗</span> when it can no longer start one.</li>
          <li>Untangle <b>both words</b> before the 90-second timer runs out.</li>
        </ol>
        <p class="controls">Mouse: click &nbsp;·&nbsp; Keys: <b>1 / 2</b> switch thread · <b>H</b> hint · <b>U</b> undo · <b>R</b> reset round · <b>M</b> sound</p>
      </section>
    </div>
    <button class="bigbtn" data-action="start">▶ &nbsp;Start untangling</button>
    ${best > 0 ? `<p class="best">Best score so far: <b>${best}</b></p>` : '<p class="best">8 rounds · words grow from 3 letters to 7 · fastest untangler wins</p>'}
  </main>`;
}

function statusLine(status) {
  if (status === 'word') return '<span class="good">✓ spells a word!</span>';
  if (status === 'broken') return '<span class="bad">✗ can’t start a word — move a letter</span>';
  if (status === 'prefix') return '<span class="ok">… could be a word, keep pulling</span>';
  return '<span class="muted">waiting for letters…</span>';
}

function threadPanelHtml(state, thread) {
  const view = threadView(state, thread);
  const isRed = thread === THREAD_RED;
  const name = isRed ? 'Red thread' : 'Blue thread';
  const targetLen = state.words[thread].length;
  const active = state.activeThread === thread;
  const slots = [];
  for (let i = 0; i < targetLen; i++) {
    const ch = view.letters[i] || '';
    slots.push(`<span class="slot${ch ? ' filled' : ''}">${esc(ch)}</span>`);
  }
  return `<section class="thread ${isRed ? 'red' : 'blue'}${active ? ' active' : ''} ${view.status}" data-thread-select="${thread}" title="Click to make this the active thread">
    <div class="thread-head">
      <span class="thread-name">${isRed ? '🔴' : '🔵'} ${name} · ${targetLen} letters</span>
      ${active ? '<span class="active-tag">ACTIVE — letters go here</span>' : '<span class="inactive-tag">click to activate</span>'}
    </div>
    <div class="slots">${slots.join('')}</div>
    <div class="thread-status">${statusLine(view.status)}</div>
  </section>`;
}

function playHtml(state) {
  const tiles = state.tiles.map((t) => {
    const assigned = state.assignment[t.id];
    const cls = assigned === THREAD_RED ? 'in-red' : assigned === THREAD_BLUE ? 'in-blue' : '';
    return `<button class="tile ${cls}" data-tile="${t.id}" title="Click to ${assigned !== undefined ? 'send back to the tangle' : 'pull onto the active thread'}">${esc(t.ch)}</button>`;
  }).join('');
  const pct = Math.round((state.timeLeft / ROUND_SECONDS) * 100);
  const lowTime = state.timeLeft <= 15;
  return `${headerHtml(state)}
  <main class="screen play">
    <div class="timer ${lowTime ? 'low' : ''}">
      <div class="timer-bar" id="timer-bar" style="width:${pct}%"></div>
      <span class="timer-text" id="timer-text">⏱ ${state.timeLeft}s left to untangle round ${state.round + 1}</span>
    </div>
    <p class="prompt">Two words are woven into this string. Pull each letter onto the right thread — <b>both threads must spell real words</b>.</p>
    <div class="tangle" aria-label="The tangled string">${tiles}</div>
    <div class="threads">
      ${threadPanelHtml(state, THREAD_RED)}
      ${threadPanelHtml(state, THREAD_BLUE)}
    </div>
    <div class="actions">
      <button class="btn" data-action="hint" ${state.hintsLeft <= 0 ? 'disabled' : ''}>💡 Hint (${state.hintsLeft} left, −25 pts)</button>
      <button class="btn" data-action="undo" ${state.history.length === 0 ? 'disabled' : ''}>↩ Undo (U)</button>
      <button class="btn" data-action="reset">⟲ Reset round (R)</button>
      <span class="hint-note">Tip: a thread that turns red can’t be a word — undo the last letter.</span>
    </div>
  </main>`;
}

function roundEndHtml(state) {
  const r = state.roundResult;
  const lastRound = state.round + 1 >= 8;
  return `${headerHtml(state)}
  <main class="screen roundend">
    <h1 class="${r.solved ? 'good' : 'bad'}">${r.solved ? '🎉 Untangled!' : '⏰ Time’s up!'}</h1>
    <p class="reveal">The tangle was <b class="wordreveal">${esc(r.words[0])}</b> + <b class="wordreveal">${esc(r.words[1])}</b></p>
    <p class="reason">${esc(r.reason)}</p>
    ${r.solved ? `<div class="points">
      <div>Round points <b>+${r.points}</b></div>
      <div class="dim">100 base + ${r.timeBonus} time bonus${r.streakBonus ? ` + ${r.streakBonus} streak bonus` : ''}</div>
    </div>` : ''}
    <p class="scoreline">Score: <b>${state.score}</b> · Solved: <b>${state.roundsSolved}/${state.round + 1}</b></p>
    <button class="bigbtn" data-action="next">${lastRound ? 'See final results →' : 'Next round →'}</button>
  </main>`;
}

function gameEndHtml(state) {
  saveBest(state.score);
  const best = bestScore();
  const words = state.solvedWords.map(([a, b]) => `<li><b>${esc(a)}</b> + <b>${esc(b)}</b></li>`).join('');
  return `${headerHtml(state)}
  <main class="screen gameend">
    <h1>🧶 That’s every tangle!</h1>
    <p class="finalscore">Final score <b>${state.score}</b>${state.score >= best && state.score > 0 ? ' — a new best! 🏆' : ` · best ${best}`}</p>
    <p class="scoreline">Words untangled: <b>${state.roundsSolved}/8</b> · Best streak: <b>🔥 ${state.bestStreak}</b> · Hints used: <b>${state.hintsUsedTotal}</b></p>
    ${words ? `<h2>Words you unraveled</h2><ul class="wordlist">${words}</ul>` : '<p>No tangle solved this time — the words were hiding well.</p>'}
    <button class="bigbtn" data-action="again">↻ &nbsp;Play again</button>
    <p class="best">Tip: solve rounds without hints to grow a streak — each streak round adds +25.</p>
  </main>`;
}

export function render(state) {
  const app = $('#app');
  if (state.screen === 'title') app.innerHTML = titleHtml(state);
  else if (state.screen === 'playing') app.innerHTML = playHtml(state);
  else if (state.screen === 'roundEnd') app.innerHTML = roundEndHtml(state);
  else if (state.screen === 'gameEnd') app.innerHTML = gameEndHtml(state);
}

// Cheap per-second clock update: no full re-render while playing.
export function updateTimer(state) {
  const bar = $('#timer-bar');
  const text = $('#timer-text');
  if (!bar || !text) return;
  bar.style.width = `${Math.round((state.timeLeft / ROUND_SECONDS) * 100)}%`;
  text.textContent = `⏱ ${state.timeLeft}s left to untangle round ${state.round + 1}`;
  const timer = bar.parentElement;
  if (timer) timer.classList.toggle('low', state.timeLeft <= 15);
}

// Flash a message on a thread panel (e.g. "thread is full").
export function flashThread(thread, message) {
  const panel = document.querySelector(`.thread.${thread === THREAD_RED ? 'red' : 'blue'}`);
  if (!panel) return;
  const status = panel.querySelector('.thread-status');
  if (!status) return;
  const old = status.innerHTML;
  status.innerHTML = `<span class="bad">${esc(message)}</span>`;
  panel.classList.add('shake');
  setTimeout(() => {
    status.innerHTML = old;
    panel.classList.remove('shake');
  }, 1200);
}
