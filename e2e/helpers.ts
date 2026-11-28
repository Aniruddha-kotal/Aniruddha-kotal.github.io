import type { Page } from '@playwright/test';

/** Console messages that are noise from headless software WebGL, not from the site. */
const IGNORED_CONSOLE = [/GL Driver Message/i, /GPU stall/i, /swiftshader/i];

/** Collects uncaught exceptions and console errors for the lifetime of the page. */
export function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    if (IGNORED_CONSOLE.some((pattern) => pattern.test(text))) return;
    errors.push(`console: ${text}`);
  });
  return errors;
}

/** Opens the site and waits until the intro loader has finished. */
export async function openSite(page: Page): Promise<void> {
  await page.goto('/', { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.dataset.ready === 'true');
}

/** Scrolls to the very bottom in steps, like a visitor reading the page, then waits for effects. */
export async function scrollThroughPage(page: Page): Promise<void> {
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = Math.max(300, Math.floor((await page.evaluate(() => window.innerHeight)) * 0.7));
  for (let y = 0; y < total; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(110);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(2200);
}
