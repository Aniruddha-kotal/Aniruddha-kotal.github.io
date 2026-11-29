import { expect, test } from '@playwright/test';
import { openSite, scrollThroughPage, trackErrors } from './helpers';

const SECTIONS = ['hero', 'about', 'experience', 'skills', 'projects', 'gallery', 'contact'];

test.describe('page load', () => {
  test('loads cleanly and the intro loader gets out of the way', async ({ page }) => {
    const errors = trackErrors(page);
    await openSite(page);

    await expect(page).toHaveTitle(/Aniruddha Kotal \| Software Developer/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/software developer/i);
    await expect(page.locator('#loader')).toBeHidden({ timeout: 5000 });
    expect(errors).toEqual([]);
  });

  test('has every section, one h1, and a heading for each section', async ({ page }) => {
    await openSite(page);
    for (const id of SECTIONS) await expect(page.locator(`#${id}`)).toBeAttached();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(6);
  });

  test('never scrolls sideways', async ({ page }) => {
    await openSite(page);
    await scrollThroughPage(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });
});

test.describe('navigation', () => {
  test('nav links scroll to their section and mark it current (desktop)', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'inline nav is desktop only');
    await openSite(page);
    await page.waitForTimeout(1500);

    for (const [label, id] of [
      ['About', 'about'],
      ['Experience', 'experience'],
      ['Projects', 'projects'],
      ['Contact', 'contact'],
    ] as const) {
      await page
        .getByRole('navigation', { name: 'Primary' })
        .getByRole('link', { name: label })
        .click();
      await expect
        .poll(
          async () =>
            Math.abs(await page.locator(`#${id}`).evaluate((el) => el.getBoundingClientRect().top)),
          {
            timeout: 6000,
          },
        )
        .toBeLessThan(4);
      await expect(
        page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: label }),
      ).toHaveAttribute('aria-current', 'location');
    }
  });

  test('mobile menu opens, navigates and closes', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'menu button is mobile only');
    await openSite(page);

    const toggle = page.getByRole('button', { name: 'Menu' });
    await toggle.click();
    await expect(page.getByRole('button', { name: 'Close' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await page.getByRole('link', { name: /Skills/ }).click();
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    await expect
      .poll(
        async () =>
          Math.abs(await page.locator('#skills').evaluate((el) => el.getBoundingClientRect().top)),
        {
          timeout: 6000,
        },
      )
      .toBeLessThan(4);
  });

  test('skip link is the first tab stop and moves focus to the main content', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'keyboard navigation is a desktop concern');
    await openSite(page);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#top')).toBeFocused();
  });

  test('"Get in touch" glides to the contact section', async ({ page }) => {
    await openSite(page);
    await page.getByRole('link', { name: 'Get in touch' }).click();
    await expect
      .poll(
        async () =>
          Math.abs(await page.locator('#contact').evaluate((el) => el.getBoundingClientRect().top)),
        {
          timeout: 7000,
        },
      )
      .toBeLessThan(4);
  });
});

test.describe('resume', () => {
  test('the hero button downloads a one-page PDF', async ({ page }) => {
    await openSite(page);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'Download resume' }).first().click(),
    ]);
    expect(download.suggestedFilename()).toBe('Aniruddha-Kotal-Resume.pdf');
    const response = await page.request.get('/resume/Aniruddha-Kotal-Resume.pdf');
    expect(response.headers()['content-type']).toContain('application/pdf');
    const body = await response.body();
    expect(body.subarray(0, 4).toString()).toBe('%PDF');
    // One page. The phone number is intentionally in the PDF; the page and AI files omit it.
    expect(body.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).toHaveLength(1);
  });
});

test.describe('motion', () => {
  test('every scroll-revealed element ends up visible', async ({ page }) => {
    await openSite(page);
    await scrollThroughPage(page);
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll('[data-reveal]')]
        .filter((el) => Number(getComputedStyle(el).opacity) < 0.99)
        .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 30)}`),
    );
    expect(hidden).toEqual([]);
  });

  test('the 3D hero comes alive on capable browsers', async ({ page }) => {
    await openSite(page);
    await expect(page.locator('[data-live="true"] canvas')).toBeVisible({ timeout: 20_000 });
  });

  test('desktop gets the custom cursor, touch devices keep the normal one', async ({
    page,
    isMobile,
  }) => {
    await openSite(page);
    await page.mouse.move(300, 300);
    await page.mouse.move(340, 320);
    const hasCursor = await page.evaluate(() =>
      document.documentElement.classList.contains('has-cursor'),
    );
    expect(hasCursor).toBe(!isMobile);
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows all content immediately with no effects to wait for', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.locator('#loader')).toBeHidden({ timeout: 10_000 });

    const state = await page.evaluate(() => ({
      hiddenReveals: [...document.querySelectorAll('[data-reveal]')].filter(
        (el) => Number(getComputedStyle(el).opacity) < 0.99,
      ).length,
      customCursor: document.documentElement.classList.contains('has-cursor'),
      splitChars: document.querySelectorAll('[data-char]').length,
    }));
    expect(state).toEqual({ hiddenReveals: 0, customCursor: false, splitChars: 0 });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/software developer/i);
    expect(errors).toEqual([]);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the content is readable and the loader dismisses itself', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/software developer/i);
    await expect(page.getByText('Cornerstone OnDemand').first()).toBeAttached();
    await expect(page.getByRole('link', { name: 'Download resume' }).first()).toHaveAttribute(
      'href',
      '/resume/Aniruddha-Kotal-Resume.pdf',
    );
    // CSS-only failsafe hides the loader after about 4.6 seconds even if no script ever runs.
    await expect(page.locator('#loader')).toBeHidden({ timeout: 8000 });
  });
});
