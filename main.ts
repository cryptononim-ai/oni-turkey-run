// Turkey Run: Escape the Farm — make.fun turkey-run-game-01 entry.
//
// What this program does, in one sentence: it packages the finished game
// (the static files in game/) plus its four staged screenshots into the
// folder the judge reads, and writes the dossier.json summary beside them.
//
// The game itself is plain HTML + canvas + ES modules under game/ — it runs
// offline in a desktop browser, no libraries, no network calls. The shots in
// screenshots/ are the four staged moments (title, play, chase, caught);
// the first file by name is the cover image.
//
// Usage:
//   node main.ts [--out <dir>] [--help]
//   MAKEFUN_OUTPUT_DIR=<dir> node main.ts
//
// By default the output goes to /output (the grader's folder). Outside the
// grader, point it somewhere local instead, for example:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// or the same thing with a flag:
//   node main.ts --out out
//
// Before the dossier is written, the program checks the scorer's own caps
// and refuses to hand in an entry the scorer would refuse: more than 4
// screenshots, a screenshot over 256 KiB, more than 993 game files, game
// files over 48 MiB in total, or a game path over 1000 bytes. A violation
// prints exactly what broke and exits non-zero instead of writing a dossier
// the judge would reject.

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Caps the scorer enforces (competition reference/gate.json). Only the
// dossier-text cap shapes bytes; the rest refuse an entry outright.
const MAX_SHOTS = 4;
const MAX_SHOT_BYTES = 262144; // 256 KiB per screenshot
const MAX_GAME_FILES = 993;
const MAX_GAME_BYTES = 50331648; // 48 MiB of game files, all together
const MAX_GAME_PATH_BYTES = 1000;
const MAX_DOSSIER_TEXT_BYTES = 163840;

const VERSION = 'turkey-run 1.1.0';

function showHelp(): void {
  console.log(`${VERSION} — package Turkey Run for the make.fun judge`);
  console.log('');
  console.log('usage: node main.ts [--out <dir>] [--help]');
  console.log('  --out <dir>  write game/, screenshots/ and dossier.json here');
  console.log('                 (default: $MAKEFUN_OUTPUT_DIR, else /output)');
  console.log('  --help, -h   print this and exit');
}

function pickOutputDir(argv: string[]): string {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--help' || argv[i] === '-h') {
      showHelp();
      process.exit(0);
    }
    if (argv[i] === '--out' && i + 1 < argv.length) return argv[i + 1];
    if (argv[i].startsWith('--out=')) return argv[i].slice('--out='.length);
  }
  return process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
}

type GameStats = { files: number; bytes: number; longestPath: number };

function walkGame(dir: string, stats: GameStats): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkGame(full, stats);
    } else if (entry.isFile()) {
      stats.files += 1;
      stats.bytes += fs.statSync(full).size;
      stats.longestPath = Math.max(stats.longestPath, Buffer.byteLength(full));
    }
  }
}

function fail(message: string): never {
  console.error(`turkey-run: ${message}`);
  process.exit(1);
}

// Check the packaged output against every cap the scorer enforces, and
// stop with a clear message instead of handing in a doomed entry.
function checkCaps(outDir: string): GameStats {
  const gameDir = path.join(outDir, 'game');
  const stats: GameStats = { files: 0, bytes: 0, longestPath: 0 };
  walkGame(gameDir, stats);
  if (stats.files > MAX_GAME_FILES) {
    fail(`game/ holds ${stats.files} files, over the ${MAX_GAME_FILES} cap`);
  }
  if (stats.bytes > MAX_GAME_BYTES) {
    fail(`game/ totals ${stats.bytes} bytes, over the ${MAX_GAME_BYTES} cap`);
  }
  if (stats.longestPath > MAX_GAME_PATH_BYTES) {
    fail(`a game path is ${stats.longestPath} bytes, over the ${MAX_GAME_PATH_BYTES} cap`);
  }

  const shotsDir = path.join(outDir, 'screenshots');
  const shots = fs.existsSync(shotsDir)
    ? fs.readdirSync(shotsDir).filter((name) => fs.statSync(path.join(shotsDir, name)).isFile())
    : [];
  if (shots.length > MAX_SHOTS) {
    fail(`${shots.length} screenshots, over the ${MAX_SHOTS} cap`);
  }
  for (const name of shots) {
    const size = fs.statSync(path.join(shotsDir, name)).size;
    if (size > MAX_SHOT_BYTES) {
      fail(`screenshot ${name} is ${size} bytes, over the ${MAX_SHOT_BYTES} cap`);
    }
  }
  return stats;
}

function main(): void {
  const outDir = pickOutputDir(process.argv.slice(2));
  const here = fileURLToPath(new URL('.', import.meta.url));

  fs.mkdirSync(outDir, { recursive: true });
  fs.cpSync(path.join(here, 'game'), path.join(outDir, 'game'), { recursive: true });
  fs.mkdirSync(path.join(outDir, 'screenshots'), { recursive: true });
  if (fs.existsSync(path.join(here, 'screenshots'))) {
    fs.cpSync(path.join(here, 'screenshots'), path.join(outDir, 'screenshots'), { recursive: true });
  }

  const stats = checkCaps(outDir);
  const shotCount = fs.readdirSync(path.join(outDir, 'screenshots')).length;

  fs.writeFileSync(
    path.join(outDir, 'dossier.json'),
    buildDossier(outDir, {
      text_max_bytes: MAX_DOSSIER_TEXT_BYTES,
      screenshots: { max: MAX_SHOTS, max_bytes: MAX_SHOT_BYTES },
      game_max_files: MAX_GAME_FILES,
      game_max_bytes: MAX_GAME_BYTES,
      game_path_max_bytes: MAX_GAME_PATH_BYTES,
    }),
  );

  console.log(
    `${VERSION}: dossier written to ${path.join(outDir, 'dossier.json')} ` +
      `(${stats.files} game files, ${stats.bytes} bytes, ${shotCount} screenshots)`,
  );
}

main();
