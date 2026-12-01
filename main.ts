// NEON VOID — entry hand-in (Node 22, standard library only).
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier from the
// kit's vendor library. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program runs twice and both runs must write the same bytes, so the
// copy walks directories in sorted order and the dossier is built purely
// from file contents — nothing here reads the clock, the environment, or
// the network.

import { chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { copyFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTreeSorted(src, dst) {
  const stat = lstatSync(src);
  if (stat.isSymbolicLink()) {
    throw new Error(`refusing symlink: ${src}`);
  }
  if (stat.isDirectory()) {
    mkdirSync(dst, { recursive: true });
    chmodSync(dst, 0o755);
    const names = readdirSync(src).sort();
    for (const name of names) {
      copyTreeSorted(join(src, name), join(dst, name));
    }
    return;
  }
  if (stat.isFile()) {
    mkdirSync(dirname(dst), { recursive: true });
    copyFileSync(src, dst);
    chmodSync(dst, 0o644);
    return;
  }
  throw new Error(`unsupported entry in game tree: ${src}`);
}

function main() {
  const gameSrc = join(repoRoot, 'game');
  const shotsSrc = join(repoRoot, 'screenshots');
  if (!existsSync(gameSrc)) throw new Error('game/ is missing from the repository');
  if (!existsSync(shotsSrc)) throw new Error('screenshots/ is missing from the repository');

  // Start from a clean output directory so a stale file can never leak in.
  // The grader mounts the output directory itself: it cannot be removed,
  // renamed or recreated, only the entries inside it can. Never rm or
  // mkdir the directory itself — clear only what is inside it, and create
  // it only when it is missing entirely.
  if (existsSync(outDir)) {
    for (const name of readdirSync(outDir)) {
      rmSync(join(outDir, name), { recursive: true, force: true });
    }
  } else {
    mkdirSync(outDir, { recursive: true });
  }

  copyTreeSorted(gameSrc, join(outDir, 'game'));
  copyTreeSorted(shotsSrc, join(outDir, 'screenshots'));

  let dossier;
  try {
    dossier = buildDossier(outDir, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused (${err.code ?? 'dossier'}): ${err.message}`);
      process.exit(1);
    }
    throw err;
  }
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  chmodSync(join(outDir, 'dossier.json'), 0o644);
  const shotNames = readdirSync(join(outDir, 'screenshots')).sort();
  console.log(`NEON VOID handed in: ${shotNames.length} screenshots (${shotNames.join(', ')}), dossier ${dossier.length} bytes -> ${outDir}`);
}

main();
