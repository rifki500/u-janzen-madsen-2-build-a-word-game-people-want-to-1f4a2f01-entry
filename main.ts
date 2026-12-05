// Tangled — the entry program (Node 22, standard library only).
// It hands the game in: copies this repository's game/ and screenshots/
// beside it into /output and writes /output/dossier.json, the summary the
// judge reads, using the vendored make.fun library. The game itself is plain
// static files (game/index.html plus its ES modules) that a desktop browser
// loads offline with no network request.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps (from the kit's competition.yaml): at most 4 screenshots,
// each at most 256 KiB; game/ at most 993 files and 48 MiB in all; no path
// under game/ over 1000 bytes; the dossier text capped at 160 KiB.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  console.log('dossier written to', join(outputDir, 'dossier.json'));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; list every problem we can see
  // so a local run shows them all before the grader does.
  console.error('dossier refused:');
  console.error(`- ${err.message}`);
  for (const line of refusalReport(join(outputDir, 'game'))) console.error(`- ${line}`);
  process.exitCode = 1;
}

// A plain-English pass over game/: counts entries and bytes, flags symlinks
// and over-long paths — the same caps buildDossier enforces, in our words.
function refusalReport(gameDir) {
  const found = [];
  let entries = 0;
  let bytes = 0;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop();
    let listing;
    try {
      listing = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
    } catch {
      found.push(`game/${rel} cannot be read`);
      continue;
    }
    for (const e of listing) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      entries++;
      if (Buffer.byteLength(path) > 1000) found.push(`game/${path} is over 1000 bytes as a path`);
      const st = lstatSync(join(gameDir, path));
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) bytes += st.size;
      else found.push(`game/${path} is a symbolic link or special file`);
    }
  }
  if (entries > 993) found.push(`game/ has ${entries} files and directories (max 993)`);
  if (bytes > 50331648) found.push(`game/ is ${bytes} bytes in all (max 48 MiB)`);
  return found;
}
