import { expect, test } from '@playwright/test';

const SITE = 'https://aniruddha-kotal.github.io';

// These checks do not depend on the viewport, so run them once.
test.describe('SEO and AI files', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'viewport independent');
  });

  test('page metadata is complete', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/`);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      `${SITE}/og.png`,
    );
    await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute(
      'content',
      '1200',
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image',
    );
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index, follow/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      /4\.5\+ years/,
    );
    await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute(
      'href',
      `${SITE}/portfolio.md`,
    );
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('JSON-LD describes the person and parses as valid JSON', async ({ page }) => {
    await page.goto('/');
    const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
    const data = JSON.parse(raw ?? '');
    expect(data['@type']).toBe('ProfilePage');
    expect(data.mainEntity['@type']).toBe('Person');
    expect(data.mainEntity.name).toBe('Aniruddha Kotal');
    expect(data.mainEntity.sameAs).toEqual(
      expect.arrayContaining(['https://github.com/Aniruddha-kotal']),
    );
  });

  test('llms.txt, llms-full.txt and portfolio.md are served as text with the content', async ({
    request,
  }) => {
    const index = await request.get('/llms.txt');
    expect(index.status()).toBe(200);
    expect(index.headers()['content-type']).toContain('text/plain');
    const indexText = await index.text();
    expect(indexText.startsWith('# Aniruddha Kotal')).toBe(true);
    expect(indexText).toContain(`${SITE}/portfolio.md`);

    const md = await request.get('/portfolio.md');
    expect(md.status()).toBe(200);
    expect(md.headers()['content-type']).toContain('text/markdown');
    const mdText = await md.text();
    for (const expected of [
      '## Work experience',
      'Cornerstone OnDemand',
      '1.6M records',
      'Spring Boot 3.5',
    ]) {
      expect(mdText).toContain(expected);
    }
    expect(mdText).not.toContain('8918086150');

    const full = await request.get('/llms-full.txt');
    expect(full.status()).toBe(200);
    expect(await full.text()).toBe(mdText);
  });

  test('robots.txt welcomes AI crawlers and points to the sitemap', async ({ request }) => {
    const text = await (await request.get('/robots.txt')).text();
    for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) {
      expect(text).toContain(`User-Agent: ${bot}`);
    }
    expect(text).not.toMatch(/Disallow:\s*\//);
    expect(text).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });

  test('sitemap.xml is valid and lists the home page', async ({ request }) => {
    const response = await request.get('/sitemap.xml');
    expect(response.headers()['content-type']).toContain('xml');
    expect(await response.text()).toContain(`<loc>${SITE}/</loc>`);
  });

  test('the share image is a real 1200x630 PNG', async ({ request }) => {
    const response = await request.get('/og.png');
    expect(response.headers()['content-type']).toBe('image/png');
    const body = await response.body();
    expect(body.subarray(1, 4).toString()).toBe('PNG');
    expect(body.readUInt32BE(16)).toBe(1200); // width in the IHDR chunk
    expect(body.readUInt32BE(20)).toBe(630); // height
    expect(body.length).toBeLessThan(600 * 1024);
  });

  test('the favicon is served', async ({ request }) => {
    const response = await request.get('/icon.svg');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('image/svg+xml');
  });

  test('assets are compressed and hashed files are cached for a year', async ({ request }) => {
    const html = await request.get('/', { headers: { 'accept-encoding': 'gzip' } });
    expect(html.headers()['content-encoding']).toBe('gzip');
    const page = await html.text();
    const asset = page.match(/\/_next\/static\/chunks\/[^"']+\.js/)?.[0];
    expect(asset).toBeTruthy();
    const js = await request.get(asset!);
    expect(js.headers()['cache-control']).toContain('immutable');
  });

  test('unknown paths return the 404 page with a 404 status', async ({ request }) => {
    const response = await request.get('/definitely-not-a-page/');
    expect(response.status()).toBe(404);
  });
});
