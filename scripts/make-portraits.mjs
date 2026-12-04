// Turns the personal photos into portfolio artwork.
//
//   1. normalises each photo (applies the camera rotation, caps the size)
//   2. cuts the subject out with Apple's on-device Vision model (scripts/cutout.swift). Nothing is
//      uploaded. The transparent PNGs are kept in source-images/cutouts/ for your own use
//   3. applies a per-photo treatment (grade, rim light, dissolving particles, B/W cinematic, ...)
//   4. writes source-images/processed/<name>.png, which `npm run images` then optimises
//
// Usage: npm run portraits [name ...]     (macOS 14+ with the Xcode command line tools)

import sharp from 'sharp';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import {
  alphaBBox,
  dissolve,
  extend,
  fadeBottom,
  grade,
  load,
  ramp,
  rimLight,
  save,
} from './portraits/fx.mjs';

const root = path.resolve(import.meta.dirname, '..');
const src = path.join(root, 'source-images');
const dirs = {
  work: path.join(src, '.work'),
  cutouts: path.join(src, 'cutouts'),
  processed: path.join(src, 'processed'),
};
for (const dir of Object.values(dirs)) mkdirSync(dir, { recursive: true });

const CUTOUT_BIN =
  process.env.CUTOUT_BIN ?? path.join(root, 'node_modules', '.cache', 'portfolio', 'cutout');

// Site palette as a gradient map: navy shadows, purple mids, cyan-white highlights.
const SITE_MAP = ramp([
  [0, '#070a1d'],
  [0.35, '#241a5e'],
  [0.62, '#5d44b0'],
  [0.85, '#c9b8ff'],
  [1, '#f3f6ff'],
]);
const CYAN = [0, 240, 255];
const PURPLE = [150, 90, 255];

function ensureCutoutTool() {
  if (existsSync(CUTOUT_BIN)) return;
  console.log('Compiling the cut-out tool (one time, about a minute)...');
  mkdirSync(path.dirname(CUTOUT_BIN), { recursive: true });
  const result = spawnSync(
    'swiftc',
    ['-O', path.join(root, 'scripts', 'cutout.swift'), '-o', CUTOUT_BIN],
    {
      stdio: 'inherit',
      timeout: 300_000,
    },
  );
  if (result.status !== 0)
    throw new Error('swiftc failed. Install the Xcode command line tools: xcode-select --install');
}

async function prepare(name, original) {
  const norm = path.join(dirs.work, `${name}.jpg`);
  await sharp(path.join(src, original))
    .rotate()
    .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 95 })
    .toFile(norm);

  const cutout = path.join(dirs.cutouts, `${name}.png`);
  const run = spawnSync(CUTOUT_BIN, [norm, cutout], { encoding: 'utf8' });
  if (run.status !== 0) throw new Error(`cut-out failed for ${name}: ${run.stderr || run.stdout}`);
  return { norm, cutout };
}

const JOBS = {
  'about-cutout': {
    original: 'about-portrait.jpeg',
    async make(files) {
      let img = await load(files.cutout, { height: 1700 });
      const bbox = alphaBBox(img);
      img = grade(img, {
        saturation: 0.8,
        strength: 0.2,
        contrast: 1.18,
        lift: -0.02,
        map: SITE_MAP,
      });
      img = await rimLight(img, { color: CYAN, light: [1, -0.35], sigma: 7, strength: 0.85 });
      img = await rimLight(img, { color: PURPLE, light: [-1, 0.45], sigma: 9, strength: 0.7 });
      // Leave room on the right for the particles to drift into.
      img = extend(img, { right: Math.round(bbox.w * 0.45) });
      img = dissolve(img, { seed: 11, start: 0.5, end: 1.0, side: 'right', bbox });
      return fadeBottom(img, 0.15);
    },
  },
};

ensureCutoutTool();
const wanted = process.argv.slice(2);
const names = wanted.length > 0 ? wanted : Object.keys(JOBS);

for (const name of names) {
  const job = JOBS[name];
  if (!job) throw new Error(`Unknown portrait "${name}". Known: ${Object.keys(JOBS).join(', ')}`);
  const started = Date.now();
  const files = await prepare(name, job.original);
  const result = await job.make(files);
  await save(result, path.join(dirs.processed, `${name}.png`));
  console.log(`✓ ${name} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
}
