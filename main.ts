// Golden Hour Garden — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ beside it into /output and writes
// /output/dossier.json with the vendored make.fun library, exactly as the kit asks.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program runs twice and both runs must write the same bytes: it writes nothing
// with a timestamp or a random value, so they do.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES, type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: game/ at most 993 files and directories and 48 MiB, every path
// at most 1,000 bytes, index.html at most 1 MiB, at most 4 screenshots of 256 KiB each,
// and the dossier text at most 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`dossier written: ${join(outDir, 'dossier.json')} (${Buffer.byteLength(dossier)} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written — buildDossier refuses this entry:');
  for (const line of auditTree(outDir, caps)) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}

/**
 * Every refusal buildDossier would make of the copied tree, one line each, so a local
 * run shows them all instead of only the first: game/ shape, screenshot shape and
 * the dossier's own size cap. It reads directory listings and each screenshot's
 * first 8 bytes only.
 */
function auditTree(dir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const fmt = (v: number): string => v.toLocaleString('en-US');
  const maxFiles = caps.game_max_files ?? 993;
  const maxBytes = caps.game_max_bytes ?? 50331648;
  const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;

  const gameRoot = join(dir, 'game');
  let entries = 0;
  let total = 0;
  let indexSize: number | undefined;
  const scan = (path: string, rel: string): void => {
    let items;
    try {
      items = readdirSync(path, { withFileTypes: true });
    } catch {
      problems.push(`dossier: game/${rel} cannot be read`);
      return;
    }
    for (const item of items) {
      const childRel = rel === '' ? item.name : `${rel}/${item.name}`;
      if (Buffer.byteLength(childRel) > maxPath) {
        problems.push(`dossier cap: game/${childRel} is a path of ${fmt(Buffer.byteLength(childRel))} bytes`);
      }
      entries += 1;
      const child = join(path, item.name);
      if (item.isDirectory()) scan(child, childRel);
      else if (item.isFile()) {
        const size = lstatSync(child).size;
        total += size;
        if (childRel === 'index.html') indexSize = size;
      } else {
        problems.push(`dossier: game/${childRel} is a symbolic link or special file`);
      }
    }
  };
  if (!existsSync(gameRoot)) problems.push('dossier: game/ is missing');
  else scan(gameRoot, '');
  if (entries > maxFiles) problems.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(maxFiles)})`);
  if (total > maxBytes) problems.push(`dossier cap: game/'s files come to ${fmt(total)} bytes (max ${fmt(maxBytes)})`);
  if (indexSize === undefined) problems.push('dossier: game/index.html is missing');
  else if (indexSize > INDEX_HTML_MAX_BYTES) {
    problems.push(`dossier cap: game/index.html is ${fmt(indexSize)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  const shotsRoot = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotSize = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsRoot)) {
    problems.push('dossier: screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsRoot, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) problems.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)})`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name} has a bad name`);
      }
      const path = join(shotsRoot, name);
      const size = lstatSync(path).size;
      if (size > maxShotSize) problems.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShotSize)})`);
      const head = readFileSync(path).subarray(0, 8);
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  return problems;
}
