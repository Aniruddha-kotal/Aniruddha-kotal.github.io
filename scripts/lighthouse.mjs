// Runs Lighthouse (mobile and desktop) against the production build and fails if a category drops
// below its threshold. Used locally (`npm run lighthouse`) and in CI.
//
// Needs: npm run build first, and a Chrome install (set CHROME_PATH to override detection).
// Reports are written to ./lighthouse-reports (git-ignored).

import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';
import * as chromeLauncher from 'chrome-launcher';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const reportsDir = path.join(root, 'lighthouse-reports');
const PORT = 4174;
const URL_UNDER_TEST = `http://127.0.0.1:${PORT}/`;

// Minimum score per category, 0 to 100.
const THRESHOLDS = { performance: 90, accessibility: 95, 'best-practices': 95, seo: 95 };

function startServer() {
  const child = spawn('node', ['scripts/serve.mjs', String(PORT)], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return new Promise((resolve, reject) => {
    child.stdout.on('data', (chunk) => String(chunk).includes('Serving') && resolve(child));
    child.on('exit', (code) => reject(new Error(`server exited early (${code})`)));
    setTimeout(() => reject(new Error('server did not start')), 10000);
  });
}

const fmt = (audit) => audit?.displayValue ?? 'n/a';

const RUNS = Number(process.env.LH_RUNS ?? 3);
const scoreOf = (lhr, id) => Math.round((lhr.categories[id].score ?? 0) * 100);

async function singleRun(config) {
  const chrome = await chromeLauncher.launch({
    chromeFlags: ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    const { lhr, report } = await lighthouse(
      URL_UNDER_TEST,
      {
        port: chrome.port,
        output: ['html', 'json'],
        logLevel: 'error',
        onlyCategories: Object.keys(THRESHOLDS),
      },
      config,
    );
    return { lhr, report };
  } finally {
    await chrome.kill();
  }
}

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

/**
 * Lighthouse scores vary run to run (a cold start can cost 20+ points), so each form factor is
 * measured RUNS times and judged on the median of every category. The run with the median
 * performance score is the one reported and saved.
 */
async function audit(label, config) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) runs.push(await singleRun(config));

  const byPerformance = [...runs].sort(
    (a, b) => scoreOf(a.lhr, 'performance') - scoreOf(b.lhr, 'performance'),
  );
  const { lhr, report } = byPerformance[Math.floor(byPerformance.length / 2)];
  writeFileSync(path.join(reportsDir, `${label}.html`), report[0]);
  writeFileSync(path.join(reportsDir, `${label}.json`), report[1]);

  const scores = Object.fromEntries(
    Object.keys(THRESHOLDS).map((id) => [id, median(runs.map((r) => scoreOf(r.lhr, id)))]),
  );
  const a = lhr.audits;
  console.log(`\n=== ${label.toUpperCase()} (median of ${RUNS}) ===`);
  console.log(
    Object.entries(scores)
      .map(([id, s]) => `${id}: ${s}`)
      .join('  |  '),
  );
  console.log(`performance per run: ${runs.map((r) => scoreOf(r.lhr, 'performance')).join(', ')}`);
  console.log(
    `FCP ${fmt(a['first-contentful-paint'])} · LCP ${fmt(a['largest-contentful-paint'])} · ` +
      `TBT ${fmt(a['total-blocking-time'])} · CLS ${fmt(a['cumulative-layout-shift'])} · SI ${fmt(a['speed-index'])}`,
  );
  const lcpEl = a['largest-contentful-paint-element']?.details?.items?.[0]?.items?.[0]?.node;
  if (lcpEl) console.log(`LCP element: ${lcpEl.selector ?? lcpEl.snippet}`);

  const failing = Object.values(a).filter(
    (x) =>
      x.score !== null &&
      x.score < 0.9 &&
      x.scoreDisplayMode !== 'informative' &&
      x.scoreDisplayMode !== 'notApplicable',
  );
  for (const f of failing)
    console.log(
      `  ! ${f.id} (${Math.round(f.score * 100)}): ${f.title}${f.displayValue ? ` [${f.displayValue}]` : ''}`,
    );

  return Object.entries(THRESHOLDS)
    .filter(([id, min]) => scores[id] < min)
    .map(([id, min]) => `${label} ${id} ${scores[id]} < ${min}`);
}

mkdirSync(reportsDir, { recursive: true });
const server = await startServer();
let failures = [];
try {
  failures = [...(await audit('mobile')), ...(await audit('desktop', desktopConfig))];
} finally {
  server.kill();
}

if (failures.length > 0) {
  console.error(`\nLighthouse thresholds not met:\n - ${failures.join('\n - ')}`);
  process.exit(1);
}
console.log('\nAll Lighthouse thresholds met.');
