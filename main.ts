// Gobble Dash — hand-in program.
//
// Copies the static game (game/) and its screenshots (screenshots/) into the
// grader's output directory and writes dossier.json with the vendored
// make.fun library, exactly like the kit starter does — re-implemented here
// with an extra sanity pass over the screenshots before handing over.
//
// Run outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Sanity pass: the scorer refuses more than 4 screenshots or any one over
// 256 KiB, so fail loudly here instead of shipping a doomed entry.
const shotDir = join(out, 'screenshots');
const shots = existsSync(shotDir) ? readdirSync(shotDir).sort() : [];
if (shots.length === 0) {
  throw new Error('no screenshots in screenshots/ — take 3 or 4 first');
}
if (shots.length > 4) {
  throw new Error(`too many screenshots: ${shots.length} (max 4)`);
}
for (const name of shots) {
  const size = statSync(join(shotDir, name)).size;
  if (size > 262144) {
    throw new Error(`screenshot ${name} is ${size} bytes (max 262144)`);
  }
  console.log(`screenshot: ${name} (${size} bytes)`);
}

// The scorer's own caps (from the kit's reference/gate.json): only
// text_max_bytes shapes the bytes; the others refuse an entry the scorer
// would refuse (more than 4 screenshots or one over 256 KiB; more than 993
// files in game/ or 48 MiB of game files in all, or a path under game/ over
// 1000 bytes; game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

console.log(`gobble-dash handed in: ${shots.length} screenshots, dossier.json written to ${out}`);
