// The Clockmaker's Last Melody — hand-in program (Node 22, standard library only).
//
// The game is this directory's game/ folder: plain static files a desktop browser loads
// offline (game/index.html and its ES modules, no library and no network request). This
// program copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (from the kit's reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse (more than 4 screenshots
// or one over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all, or a
// path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every reason buildDossier would refuse `dir`, found by walking it the same way. */
function findRefusals(dir: string): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (path: string, shown: string): void => {
    let listing;
    try {
      listing = readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${shown} cannot be read`);
      return;
    }
    for (const entry of listing) {
      const child = join(path, entry.name);
      const childShown = `${shown}${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(childShown) > GAME_PATH_MAX_BYTES) {
        found.push(`dossier cap: ${childShown} is a path of ${n(Buffer.byteLength(childShown))} bytes (max ${n(GAME_PATH_MAX_BYTES)})`);
      }
      if (entry.isDirectory()) walk(child, `${childShown}/`);
      else if (entry.isFile()) bytes += lstatSync(child).size;
      else found.push(`dossier: ${childShown} is a symbolic link or special file (game/ holds plain files and directories only)`);
    }
  };
  if (!existsSync(join(gameDir, 'index.html'))) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
  else if (lstatSync(join(gameDir, 'index.html')).size > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is over ${n(INDEX_HTML_MAX_BYTES)} bytes`);
  walk(gameDir, 'game/');
  if (entries > 993) found.push(`dossier cap: game/ has ${n(entries)} files and directories (max 993)`);
  if (bytes > 50331648) found.push(`dossier cap: game/'s files come to ${n(bytes)} bytes (max 50,331,648)`);
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > DOSSIER_MAX_IMAGES) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(DOSSIER_MAX_IMAGES)})`);
    for (const name of shots) {
      if (lstatSync(join(shotsDir, name)).size > DOSSIER_MAX_BYTES) {
        found.push(`dossier cap: screenshots/${name} is over ${n(DOSSIER_MAX_BYTES)} bytes`);
      }
    }
  }
  return found;
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const found = findRefusals(out);
  console.error(`main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`);
  for (const line of found) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}
