import { content } from '@/content/content';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { AI_CRAWLERS, OG_IMAGE, buildJsonLd, jsonLdString } from './seo';

describe('buildJsonLd', () => {
  const data = buildJsonLd(content);

  it('describes a ProfilePage whose main entity is the person', () => {
    expect(data['@context']).toBe('https://schema.org');
    expect(data['@type']).toBe('ProfilePage');
    expect(data.mainEntity['@type']).toBe('Person');
    expect(data.mainEntity.name).toBe(content.profile.name);
    expect(data.mainEntity.jobTitle).toBe(content.profile.role);
  });

  it('links the public profiles and the current employer', () => {
    expect(data.mainEntity.sameAs).toEqual(content.links.map((l) => l.href));
    expect(data.mainEntity.worksFor.name).toBe(content.experience[0].company);
  });

  it('lists skills and uses absolute URLs', () => {
    expect(data.mainEntity.knowsAbout).toEqual(expect.arrayContaining(['Java', 'Docker', 'RAG']));
    expect(data.url).toMatch(/^https:\/\//);
    expect(data.mainEntity.image).toBe(`${content.site.url}${OG_IMAGE.path}`);
  });

  it('does not include a phone number', () => {
    expect(JSON.stringify(data)).not.toMatch(/8918086150|telephone/);
  });
});

describe('jsonLdString', () => {
  it('escapes "<" so content cannot close the script tag, and still parses back', () => {
    const input = { name: '</script><script>alert(1)</script>', note: '<!-- x -->' };
    const out = jsonLdString(input);
    expect(out).not.toContain('<');
    expect(JSON.parse(out)).toEqual(input);
  });
});

describe('robots', () => {
  const result = robots();
  const rules = Array.isArray(result.rules) ? result.rules : [result.rules];

  it('allows every crawler, including each named AI crawler, and nothing is disallowed', () => {
    const agents = rules.map((r) => r.userAgent);
    expect(agents).toContain('*');
    for (const bot of AI_CRAWLERS) expect(agents).toContain(bot);
    for (const rule of rules) {
      expect(rule.allow).toBe('/');
      expect(rule.disallow).toBeUndefined();
    }
  });

  it('points to an absolute sitemap URL', () => {
    expect(result.sitemap).toBe(`${content.site.url}/sitemap.xml`);
  });

  it('has no duplicate crawler names', () => {
    expect(new Set(AI_CRAWLERS).size).toBe(AI_CRAWLERS.length);
  });
});

describe('sitemap', () => {
  it('lists the home page and the Markdown version with absolute URLs', () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toContain(`${content.site.url}/`);
    expect(urls).toContain(`${content.site.url}/portfolio.md`);
    for (const url of urls) expect(url).toMatch(/^https:\/\//);
  });
});
