// Image pipeline. Reads originals from ./source-images, writes AVIF + WebP at several widths to
// public/img, applies a navy/purple/cyan duotone to the abstract art, and writes a manifest
// (src/content/images.generated.json) with sizes and tiny blur placeholders.
//
// Usage: npm run images
// Metadata (EXIF, GPS) is stripped from every output file.

import sharp from 'sharp';
import { mkdirSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'source-images');
const outDir = path.join(root, 'public', 'img');
const manifestPath = path.join(root, 'src', 'content', 'images.generated.json');

// source file name -> { name, kind }
const SOURCES = {
  '826adf9ea947cf9442a6bb7b7025538a.jpg': { name: 'art-face', kind: 'art' },
  '8e63d097d80271a79ef811a4ce88522a.jpg': { name: 'art-hand', kind: 'art' },
  'aaa8c8127759b194f1a58e147bf966e7.jpg': { name: 'art-smoke', kind: 'art' },
  'WhatsApp Image 2026-11-28 at 5.06.18 PM (1).jpeg': { name: 'portrait-kurta', kind: 'photo' },
  'WhatsApp Image 2026-11-28 at 5.06.18 PM.jpeg': { name: 'portrait-rocks', kind: 'photo' },
  'WhatsApp Image 2026-11-28 at 5.06.19 PM (1).jpeg': { name: 'portrait-smile', kind: 'photo' },
  'WhatsApp Image 2026-11-28 at 5.06.19 PM.jpeg': { name: 'portrait-hall', kind: 'photo' },
  'WhatsApp Image 2026-11-28 at 5.06.20 PM (1).jpeg': { name: 'portrait-pots', kind: 'photo' },
  'WhatsApp Image 2026-11-28 at 5.06.20 PM.jpeg': { name: 'portrait-crossed', kind: 'photo' },
};

const WIDTHS = [480, 960, 1440];

// Duotone gradient stops: brightness (0..1) -> RGB
const STOPS = [
  [0.0, [10, 14, 39]], // #0A0E27
  [0.5, [91, 54, 166]], // #5B36A6
  [0.85, [0, 240, 255]], // #00F0FF
  [1.0, [232, 255, 255]],
];

function gradient(t) {
  for (let i = 1; i < STOPS.length; i++) {
    const [t1, c1] = STOPS[i];
    const [t0, c0] = STOPS[i - 1];
    if (t <= t1) {
      const k = (t - t0) / (t1 - t0);
      return c0.map((v, j) => Math.round(v + (c1[j] - v) * k));
    }
  }
  return STOPS[STOPS.length - 1][1];
}

const LUT = Array.from({ length: 256 }, (_, i) => gradient(i / 255));

async function duotone(buffer) {
  const { data, info } = await sharp(buffer)
    .rotate()
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 3);
  for (let i = 0; i < data.length; i++) {
    const [r, g, b] = LUT[data[i]];
    out[i * 3] = r;
    out[i * 3 + 1] = g;
    out[i * 3 + 2] = b;
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } })
    .png()
    .toBuffer();
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
mkdirSync(path.dirname(manifestPath), { recursive: true });

const present = new Set(readdirSync(srcDir));
const manifest = {};

for (const [file, { name, kind }] of Object.entries(SOURCES)) {
  if (!present.has(file)) {
    throw new Error(`Missing source image: ${file}`);
  }
  const input = path.join(srcDir, file);
  const base = kind === 'art' ? await duotone(await sharp(input).toBuffer()) : null;
  const pipeline = () => (base ? sharp(base) : sharp(input).rotate());

  const meta = await pipeline().metadata();
  const aspect = meta.width / meta.height;

  const widths = WIDTHS.filter((w) => w <= meta.width);
  if (widths.length === 0 || widths[widths.length - 1] < meta.width) {
    if (meta.width < WIDTHS[WIDTHS.length - 1]) widths.push(meta.width);
  }

  for (const w of widths) {
    const resized = () => pipeline().resize({ width: w, withoutEnlargement: true });
    await resized()
      .avif({ quality: 55, effort: 4 })
      .toFile(path.join(outDir, `${name}-${w}.avif`));
    await resized()
      .webp({ quality: 78 })
      .toFile(path.join(outDir, `${name}-${w}.webp`));
  }

  const blurBuf = await pipeline().resize({ width: 16 }).blur(1).jpeg({ quality: 50 }).toBuffer();

  manifest[name] = {
    kind,
    aspect: Number(aspect.toFixed(4)),
    width: widths[widths.length - 1],
    height: Math.round(widths[widths.length - 1] / aspect),
    widths,
    blur: `data:image/jpeg;base64,${blurBuf.toString('base64')}`,
  };
  console.log(`✓ ${name} -> ${widths.join(', ')} px`);
}

// High-contrast grayscale of the face art. The hero particle shader samples this (not the
// tinted version) so mid-tones stay bright enough to read as a face. Not used as a visible image.
const faceFile = Object.entries(SOURCES).find(([, v]) => v.name === 'art-face')[0];
await sharp(path.join(srcDir, faceFile))
  .rotate()
  .greyscale()
  .normalise()
  .resize({ width: 480 })
  .webp({ quality: 85 })
  .toFile(path.join(outDir, 'art-face-mask.webp'));
console.log('✓ art-face-mask (particle source)');

writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Manifest written: ${path.relative(root, manifestPath)}`);
