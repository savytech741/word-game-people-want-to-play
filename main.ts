// Chainspell — the hand-in program (Node 22, standard library only).
// The game is static files under game/ (game/index.html opens in desktop Chrome,
// plays with keyboard and mouse, no network, no build step). This program copies
// game/ and screenshots/ beside it to /output and writes /output/dossier.json,
// the summary the judge reads, with the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others refuse
// an entry the scorer would refuse (more than 4 screenshots or one over 256 KiB;
// more than 993 files in game/ or 48 MiB of game files in all).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

let dossier;
try {
  dossier = buildDossier(out, caps);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // A refused dossier is a failed run, not a crash: say why and exit 1.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exit(1);
}
writeFileSync(join(out, 'dossier.json'), dossier);

// A short human-readable summary of the entry, printed and saved beside the dossier.
const summary = [
  'Chainspell — a word-chain game for make.fun',
  'Competition: u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01',
  'Game: chain words by last letter, every word must contain the spark letter;',
  '3 hearts, a shrinking per-word timer, levels, streak bonuses, 25 words to win.',
  'Play: serve game/ and open game/index.html in desktop Chrome.',
  `Dossier: ${Buffer.byteLength(dossier, 'utf8')} bytes, written to dossier.json.`,
].join('\n');
console.log(summary);
writeFileSync(join(out, 'entry.txt'), summary + '\n');
