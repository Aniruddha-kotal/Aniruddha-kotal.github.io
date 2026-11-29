// Static file server for the exported site (./out). Used by the e2e tests and by Lighthouse.
// It mimics what GitHub Pages / Cloudflare Pages do in production: gzip for text, long-lived
// caching for hashed assets, and directory index.html (trailingSlash export).
//
// Usage: node scripts/serve.mjs [port]      (default 4173)

import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'out');
const port = Number(process.argv[2] ?? process.env.PORT ?? 4173);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.txt', '.md', '.xml', '.svg']);

if (!existsSync(root)) {
  console.error('No ./out folder. Run `npm run build` first.');
  process.exit(1);
}

const server = createServer((req, res) => {
  const pathname = decodeURIComponent((req.url ?? '/').split('?')[0]);
  let file = path.join(root, pathname);

  if (!file.startsWith(root)) {
    res.writeHead(403).end('forbidden');
    return;
  }
  if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!existsSync(file)) {
    const notFound = path.join(root, '404.html');
    res.writeHead(404, { 'content-type': TYPES['.html'] });
    res.end(existsSync(notFound) ? readFileSync(notFound) : 'not found');
    return;
  }

  const ext = path.extname(file);
  const headers = { 'content-type': TYPES[ext] ?? 'application/octet-stream' };
  // Hashed build output never changes; everything else may.
  headers['cache-control'] = file.includes(`${path.sep}_next${path.sep}static${path.sep}`)
    ? 'public, max-age=31536000, immutable'
    : ext === '.html'
      ? 'public, max-age=0, must-revalidate'
      : 'public, max-age=3600';

  const wantsGzip = /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
  if (wantsGzip && COMPRESSIBLE.has(ext)) {
    let body;
    try {
      body = gzipSync(readFileSync(file));
    } catch {
      res.writeHead(404, { 'content-type': TYPES['.html'] }).end('not found');
      return;
    }
    res.writeHead(200, {
      ...headers,
      'content-encoding': 'gzip',
      vary: 'accept-encoding',
      'content-length': body.length,
    });
    res.end(body);
    return;
  }

  // A rebuild replaces ./out while the server is running, so a file can vanish between the
  // existence check and the read. Answer 404 instead of letting the stream error crash the process.
  const stream = createReadStream(file);
  stream.once('open', () => {
    res.writeHead(200, { ...headers, 'content-length': statSync(file).size });
    stream.pipe(res);
  });
  stream.once('error', () => {
    if (!res.headersSent) res.writeHead(404, { 'content-type': TYPES['.html'] });
    res.end('not found');
  });
});

server.listen(port, '127.0.0.1', () => console.log(`Serving ./out on http://127.0.0.1:${port}`));
