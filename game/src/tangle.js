// The tangle itself: weaving two words into one string, and reading the two
// threads back out of it. A tile knows which word it came from (its `word`
// index, 0 or 1) and its position inside that word (`at`). The player never
// sees those fields; they are the answer key the feedback checks against.
//
// Weaving keeps each word's letters in order (a shuffle-merge): take the
// next letter from word A or word B at random until both are spent. The
// woven string therefore has exactly one correct split, up to swapping the
// two threads, and every letter the player places either keeps its thread a
// prefix of its word or breaks it — that is the whole puzzle.

export const THREAD_RED = 0;
export const THREAD_BLUE = 1;

// Weave two words into tiles. Each tile: { ch, word, at, id }.
// `id` is the tile's index in the woven string and never changes, so a
// thread's letters are always read back in woven order.
export function weave(wordA, wordB, rng) {
  // A weave that lands as two solid blocks ("DOGCAT") is no puzzle at all,
  // so re-deal until the words genuinely interleave: count the runs of
  // same-word tiles and require at least 3 (4 for the longer rounds). The
  // retries consume the same seeded rng, so a seed still replays one tangle.
  const minRuns = wordA.length + wordB.length >= 10 ? 4 : 3;
  for (let attempt = 0; attempt < 50; attempt++) {
    const tiles = weaveOnce(wordA, wordB, rng);
    let runs = 1;
    for (let i = 1; i < tiles.length; i++) {
      if (tiles[i].word !== tiles[i - 1].word) runs++;
    }
    if (runs >= minRuns || attempt === 49) return tiles;
  }
  return weaveOnce(wordA, wordB, rng);
}

function weaveOnce(wordA, wordB, rng) {
  const words = [wordA, wordB];
  const counts = [wordA.length, wordB.length];
  const taken = [0, 0];
  const tiles = [];
  while (taken[0] < counts[0] || taken[1] < counts[1]) {
    const options = [];
    if (taken[0] < counts[0]) options.push(0);
    if (taken[1] < counts[1]) options.push(1);
    const w = options[Math.floor(rng() * options.length)];
    tiles.push({ ch: words[w][taken[w]], word: w, at: taken[w], id: tiles.length });
    taken[w]++;
  }
  return tiles;
}

// The letters of one thread, read in woven order — the only order that can
// spell the hidden word, since weaving preserves each word's order.
export function threadLetters(tiles, assignment, thread) {
  return tiles
    .filter((t) => assignment[t.id] === thread)
    .map((t) => t.ch)
    .join('');
}

// How a thread reads right now, against the two hidden words.
//   'word'   — the thread spells one of the hidden words exactly.
//   'prefix' — the thread is a proper start of one of the hidden words.
//   'broken' — the thread cannot be the start of either hidden word.
//   'empty'  — nothing assigned yet.
export function threadStatus(letters, wordA, wordB) {
  if (letters.length === 0) return 'empty';
  for (const w of [wordA, wordB]) {
    if (letters === w) return 'word';
  }
  for (const w of [wordA, wordB]) {
    if (w.startsWith(letters)) return 'prefix';
  }
  return 'broken';
}

// Is this assignment the solved state? Both threads spell the two hidden
// words, in either order.
export function isSolved(tiles, assignment, wordA, wordB) {
  const red = threadLetters(tiles, assignment, THREAD_RED);
  const blue = threadLetters(tiles, assignment, THREAD_BLUE);
  return (
    (red === wordA && blue === wordB) ||
    (red === wordB && blue === wordA)
  );
}

// The woven string the player sees, e.g. "CDAOTG" for CAT + DOG.
export function wovenString(tiles) {
  return tiles.map((t) => t.ch).join('');
}
