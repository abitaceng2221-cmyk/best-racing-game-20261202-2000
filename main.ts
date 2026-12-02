// Hand-in program for Coral Cay Grand Prix, a make.fun racing-game entry.
// Copies game/ and screenshots/ into the output directory and writes the
// dossier the judge reads, using the kit's unmodified vendor library.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const dest = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The output directory itself may sit under a read-only parent in the
// grader, so it is never removed: create it if needed, then clear only
// the entries inside it before copying the fresh hand-in over.
mkdirSync(dest, { recursive: true });
for (const entry of readdirSync(dest)) {
  rmSync(join(dest, entry), { recursive: true, force: true });
}

cpSync(join(here, 'game'), join(dest, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(dest, 'screenshots'), { recursive: true });

// Caps match the bounty rules exactly: a 160 KiB source text, at most
// four screenshots of 256 KiB each, and the game file limits. The output
// is deterministic — no clocks or randomness — so both grader runs of
// this program write byte-identical dossiers.
const dossier = buildDossier(dest, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(dest, 'dossier.json'), dossier);
console.log('handed in game/, screenshots/ and dossier.json to', dest);
