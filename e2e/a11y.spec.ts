import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { openSite, scrollThroughPage } from './helpers';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'];

function summarize(violations: Awaited<ReturnType<AxeBuilder['analyze']>>['violations']): string[] {
  return violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help} -> ${v.nodes
        .slice(0, 3)
        .map((n) => n.target.join(' '))
        .join(' | ')}`,
  );
}

test.describe('accessibility (axe, WCAG 2.1 A and AA)', () => {
  test('the page has no violations once fully revealed', async ({ page }) => {
    await openSite(page);
    await scrollThroughPage(page);
    // Let text animations finish so contrast is measured on settled, fully opaque text.
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);

    const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(summarize(results.violations)).toEqual([]);
  });

  test('the page has no violations with reduced motion', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.locator('#loader')).toBeHidden({ timeout: 10_000 });
    const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(summarize(results.violations)).toEqual([]);
    await context.close();
  });

  test('the mobile menu overlay has no violations when open', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile menu only');
    await openSite(page);
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.waitForTimeout(400);
    const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect(summarize(results.violations)).toEqual([]);
  });

  test('every interactive element is reachable and shows a visible focus ring', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'keyboard navigation is a desktop concern');
    await openSite(page);
    await page.waitForTimeout(1500);

    const stops = new Set<string>();
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const style = getComputedStyle(el);
        const hasRing = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
        return {
          label: (el.getAttribute('aria-label') ?? el.textContent ?? el.tagName)
            .trim()
            .slice(0, 40),
          hasRing,
        };
      });
      if (!info) continue;
      stops.add(info.label);
      // Custom controls draw their own focus style; links and buttons must show the outline.
      expect(info.hasRing, `focus ring missing on "${info.label}"`).toBe(true);
    }
    expect(stops.size).toBeGreaterThan(10);
  });
});
