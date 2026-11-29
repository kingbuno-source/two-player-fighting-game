// Rooftop Rumble — the hand-in program.
//
// Copies the playable game (game/) and its screenshots (screenshots/)
// from this repository into /output, then writes /output/dossier.json
// with buildDossier from the kit's library (vendor/makefun-game.ts).
// Node 22, standard library only; nothing is installed before it runs.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

/** Copy one top-level directory of the repository into /output. */
function copyIntoOutput(name: string): void {
  const src = join(REPO_ROOT, name);
  if (!existsSync(src)) {
    throw new Error(`Rooftop Rumble: ${name}/ is missing from the repository`);
  }
  cpSync(src, join(OUTPUT_DIR, name), { recursive: true });
}

/** Fail fast when the game's page is missing; the gate needs it. */
function requireGamePage(): void {
  if (!existsSync(join(REPO_ROOT, 'game', 'index.html'))) {
    throw new Error('Rooftop Rumble: game/index.html is missing from the repository');
  }
}

/** How many files a directory tree holds, for the run summary. */
function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) n += countFiles(join(dir, entry.name));
    else if (entry.isFile()) n++;
  }
  return n;
}

requireGamePage();
mkdirSync(OUTPUT_DIR, { recursive: true });
copyIntoOutput('game');
copyIntoOutput('screenshots');

const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);

const gameFiles = countFiles(join(OUTPUT_DIR, 'game'));
const shotFiles = countFiles(join(OUTPUT_DIR, 'screenshots'));
console.log(`Rooftop Rumble: wrote ${OUTPUT_DIR} (${gameFiles} game files, ${shotFiles} screenshots, dossier.json is ${dossier.length} bytes)`);
