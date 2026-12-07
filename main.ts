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

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as dossierLib from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

fs.mkdirSync(outDir, { recursive: true });
fs.cpSync(path.join(here, 'game'), path.join(outDir, 'game'), { recursive: true });
fs.mkdirSync(path.join(outDir, 'screenshots'), { recursive: true });
if (fs.existsSync(path.join(here, 'screenshots'))) {
  fs.cpSync(path.join(here, 'screenshots'), path.join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's own caps (from the kit's reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse (more than 4 screenshots
// or one over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all, or a
// path under game/ over 1000 bytes).
const caps: dossierLib.DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

/** Every reason buildDossier would refuse `dir`, found by walking it with a stack. */
function auditEntry(dir: string): string[] {
  const problems: string[] = [];
  const gameDir = path.join(dir, 'game');
  const indexPath = path.join(gameDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    problems.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
  } else if (fs.lstatSync(indexPath).size > dossierLib.INDEX_HTML_MAX_BYTES) {
    problems.push(`dossier cap: game/index.html is over ${fmt(dossierLib.INDEX_HTML_MAX_BYTES)} bytes`);
  }
  let entries = 0;
  let bytes = 0;
  const pending: { dir: string; shown: string }[] = [{ dir: gameDir, shown: 'game/' }];
  while (pending.length > 0) {
    const current = pending.pop()!;
    let listing;
    try {
      listing = fs.readdirSync(current.dir, { withFileTypes: true });
    } catch {
      problems.push(`dossier: ${current.shown} cannot be read`);
      continue;
    }
    for (const entry of listing) {
      const child = path.join(current.dir, entry.name);
      const shown = `${current.shown}${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(shown) > dossierLib.GAME_PATH_MAX_BYTES) {
        problems.push(`dossier cap: ${shown} is a path of ${fmt(Buffer.byteLength(shown))} bytes (max ${fmt(dossierLib.GAME_PATH_MAX_BYTES)})`);
      }
      if (entry.isDirectory()) {
        pending.push({ dir: child, shown: `${shown}/` });
      } else if (entry.isFile()) {
        bytes += fs.lstatSync(child).size;
      } else {
        problems.push(`dossier: ${shown} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  }
  if (entries > 993) problems.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max 993)`);
  if (bytes > 50331648) problems.push(`dossier cap: game/'s files come to ${fmt(bytes)} bytes (max 50,331,648)`);
  const shotsDir = path.join(dir, 'screenshots');
  if (!fs.existsSync(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = fs.readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > dossierLib.DOSSIER_MAX_IMAGES) {
      problems.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(dossierLib.DOSSIER_MAX_IMAGES)})`);
    }
    for (const name of shots) {
      if (fs.lstatSync(path.join(shotsDir, name)).size > dossierLib.DOSSIER_MAX_BYTES) {
        problems.push(`dossier cap: screenshots/${name} is over ${fmt(dossierLib.DOSSIER_MAX_BYTES)} bytes`);
      }
    }
  }
  return problems;
}

try {
  fs.writeFileSync(path.join(outDir, 'dossier.json'), dossierLib.buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof dossierLib.DossierError)) throw err;
  const found = auditEntry(outDir);
  console.error(`main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`);
  for (const line of found) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}
