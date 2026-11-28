// Generates public/og.png (1200x630), the image shown when the link is shared.
// It is a screenshot of the real hero section, so it uses the site's fonts and the 3D face.
//
// Usage: npm run build && npm run og     (needs the static export in ./out)
// Re-run it when the hero changes, then commit public/og.png.

import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'out');
const target = path.join(root, 'public', 'og.png');

if (!existsSync(path.join(outDir, 'index.html'))) {
  console.error('No static export found. Run `npm run build` first.');
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.txt': 'text/plain',
};

// Tiny static file server for the exported site.
const server = createServer((req, res) => {
  let urlPath = decodeURIComponent((req.url ?? '/').split('?')[0]);
  let file = path.join(outDir, urlPath);
  if (!file.startsWith(outDir)) {
    res.writeHead(403).end();
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!existsSync(file)) {
    res.writeHead(404).end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();

const browser = await chromium.launch({
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
});

try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true', null, {
    timeout: 15000,
  });
  await page.waitForSelector('[data-live="true"]', { timeout: 20000 });
  await page.waitForTimeout(4500); // let the particle intro finish

  // Remove UI chrome that does not belong in a share card.
  await page.addStyleTag({
    content: `
      header, a[href="#about"][class*="cue"], [class*="ScrollProgress"], [class*="track"] { display: none !important; }
      [class*="actions"] { display: none !important; }
      html.has-cursor, html.has-cursor * { cursor: auto !important; }
    `,
  });
  await page.waitForTimeout(300);

  const raw = await page.screenshot({
    type: 'png',
    clip: { x: 0, y: 0, width: 1200, height: 630 },
  });
  await sharp(raw).png({ palette: true, quality: 90, compressionLevel: 9 }).toFile(target);
  const size = statSync(target).size;
  console.log(`Wrote public/og.png (${Math.round(size / 1024)} KB)`);
  if (size > 600 * 1024)
    console.warn('Warning: og.png is over 600 KB; some platforms reject large images.');
} finally {
  await browser.close();
  server.close();
}
