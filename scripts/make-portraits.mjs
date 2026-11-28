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
  blurChannel,
  clamp,
  dissolve,
  extend,
  fadeBottom,
  grade,
  load,
  luma,
  mix,
  ramp,
  rimLight,
  save,
  seeded,
  smoothstep,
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

const clampIndex = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Horizontal box blur on a Float32 channel, to fake camera motion. */
function motionBlur(values, w, h, radius) {
  const out = new Float32Array(values.length);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let x = -radius; x <= radius; x++) sum += values[row + clampIndex(x, 0, w - 1)];
    for (let x = 0; x < w; x++) {
      out[row + x] = sum / (radius * 2 + 1);
      sum +=
        values[row + clampIndex(x + radius + 1, 0, w - 1)] -
        values[row + clampIndex(x - radius, 0, w - 1)];
    }
  }
  return out;
}

/**
 * Black-and-white cinematic frame: the subject stays sharp while the surroundings smear into a
 * crowd-like motion blur. Grain, vignette and a navy-to-white tone map; the edges fade to
 * transparent so the frame melts into the page.
 */
async function cinematic({ norm, cutout }, { height = 1500, seed = 5 } = {}) {
  const photo = await load(norm, { height });
  const { width: w, height: h } = photo;
  const cut = await load(cutout, { width: w, height: h });
  const n = w * h;
  const rand = seeded(seed);

  // Grayscale versions with a contrast curve.
  const subject = new Float32Array(n);
  const backdrop = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const l = luma(photo.data[i * 4], photo.data[i * 4 + 1], photo.data[i * 4 + 2]);
    subject[i] = clamp((l - 0.5) * 1.3 + 0.5 - 0.04);
    backdrop[i] = clamp((l - 0.5) * 1.15 + 0.5 - 0.1);
  }

  // Smear the surroundings: gaussian blur, then a long horizontal streak, twice.
  const tmp = { width: w, height: h, data: new Uint8ClampedArray(n * 4) };
  for (let i = 0; i < n; i++) tmp.data[i * 4] = backdrop[i] * 255;
  let smeared = await blurChannel(tmp, 0, 12);
  smeared = motionBlur(smeared, w, h, Math.round(w * 0.045));
  smeared = motionBlur(smeared, w, h, Math.round(w * 0.025));

  const mask = await blurChannel(cut, 3, 1.1);
  const tone = ramp([
    [0, '#03040d'],
    [0.5, '#646b8c'],
    [1, '#f1f4ff'],
  ]);

  const out = { width: w, height: h, data: new Uint8ClampedArray(n * 4) };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const fx = x / w;
      const fy = y / h;

      let v = mix(smeared[i] * 0.5, subject[i], mask[i]);
      // Vignette: darker toward the corners, centred a little above the middle.
      const dist = Math.hypot((fx - 0.5) * 1.15, (fy - 0.42) * 0.95);
      v *= 1 - 0.82 * smoothstep(0.25, 0.82, dist);
      // Film grain.
      v += (rand() + rand() - 1) * 0.07;

      const [r, g, b] = tone(clamp(v));
      out.data[i * 4] = r;
      out.data[i * 4 + 1] = g;
      out.data[i * 4 + 2] = b;
      out.data[i * 4 + 3] =
        255 *
        smoothstep(0, 0.1, fx) *
        smoothstep(0, 0.1, 1 - fx) *
        smoothstep(0, 0.07, fy) *
        smoothstep(0, 0.16, 1 - fy);
    }
  }
  return out;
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
  'moment-kurta': {
    original: 'WhatsApp Image 2026-11-28 at 5.06.18 PM (1).jpeg',
    async make(files) {
      let img = await load(files.cutout, { height: 1500 });
      const bbox = alphaBBox(img);
      img = grade(img, {
        saturation: 0.82,
        strength: 0.18,
        contrast: 1.14,
        lift: -0.02,
        map: SITE_MAP,
      });
      img = await rimLight(img, { color: CYAN, light: [-1, -0.3], sigma: 7, strength: 0.85 });
      img = await rimLight(img, { color: PURPLE, light: [1, 0.4], sigma: 9, strength: 0.7 });
      img = extend(img, { right: Math.round(bbox.w * 0.45) });
      img = dissolve(img, { seed: 23, start: 0.46, end: 1.0, side: 'right', bbox });
      return fadeBottom(img, 0.16);
    },
  },
  'moment-crossed': {
    original: 'WhatsApp Image 2026-11-28 at 5.06.20 PM.jpeg',
    make: (files) => cinematic(files, { height: 1500, seed: 5 }),
  },
  'moment-rocks': {
    original: 'WhatsApp Image 2026-11-28 at 5.06.18 PM.jpeg',
    async make(files) {
      let img = await load(files.cutout, { height: 1500 });
      img = grade(img, {
        saturation: 0.66,
        strength: 0.26,
        contrast: 1.18,
        lift: -0.02,
        map: SITE_MAP,
      });
      img = await rimLight(img, { color: CYAN, light: [-1, -0.5], sigma: 8, strength: 1.0 });
      img = await rimLight(img, { color: PURPLE, light: [1, 0.2], sigma: 10, strength: 0.8 });
      return fadeBottom(img, 0.12);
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
