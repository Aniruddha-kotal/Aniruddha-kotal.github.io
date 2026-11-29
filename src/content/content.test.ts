import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { content, type ImageName } from './content';
import { allImageNames, getImage, imagePath, imageSrcSet } from './images';

const publicDir = path.resolve(__dirname, '../../public');

function referencedImages(): ImageName[] {
  return [
    content.profile.portrait,
    content.backgrounds.hero,
    content.backgrounds.contact,
    ...content.gallery.map((g) => g.image),
  ];
}

describe('content', () => {
  it('has the required profile fields', () => {
    const { profile } = content;
    expect(profile.name).toBe('Aniruddha Kotal');
    expect(profile.email).toMatch(/^[^@\s]+@[^@\s]+\.[^@\s]+$/);
    expect(profile.about.length).toBeGreaterThan(0);
  });

  it('has a greeting to show above the name', () => {
    expect(content.profile.greeting.trim().length).toBeGreaterThan(2);
    expect(content.profile.greeting).toMatch(/hi/i);
  });

  it('does not expose a phone number', () => {
    const text = JSON.stringify(content);
    expect(text).not.toMatch(/\+?91\s?8918086150|8918086150/);
  });

  it('points the resume link at a PDF that exists in public/', () => {
    const { resumePath } = content.profile;
    expect(resumePath).toMatch(/^\/resume\/.+\.pdf$/);
    const file = path.join(publicDir, resumePath);
    expect(existsSync(file)).toBe(true);
    // %PDF magic number, so a broken or placeholder file is caught.
    expect(readFileSync(file).subarray(0, 4).toString()).toBe('%PDF');
  });

  it('serves a single-page resume PDF', () => {
    // The phone number is deliberately inside this PDF (and only here): it is on the owner's
    // LinkedIn too. The page, the AI files and the structured data stay free of it; see the
    // phone-number tests in this file, render.test.ts and seo.test.ts.
    const bytes = readFileSync(path.join(publicDir, content.profile.resumePath));
    const pages = bytes.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages).toHaveLength(1);
    expect(bytes.length).toBeGreaterThan(20_000);
  });

  it('lists the Instagram profile, and gives every link a brand icon', () => {
    const instagram = content.links.find((link) => link.icon === 'instagram');
    expect(instagram?.href).toBe('https://www.instagram.com/the_xoy/');
    const known = ['linkedin', 'github', 'instagram', 'leetcode', 'codingninjas', 'topmate'];
    for (const link of content.links) expect(known, link.label).toContain(link.icon);
    // One icon per link, never two links sharing a mark.
    expect(new Set(content.links.map((l) => l.icon)).size).toBe(content.links.length);
  });

  it('lists the Topmate booking page', () => {
    const topmate = content.links.find((link) => link.icon === 'topmate');
    expect(topmate?.label).toBe('Topmate');
    expect(topmate?.href).toBe('https://topmate.io/aniruddha_kotal/');
  });

  it('uses only valid absolute https links', () => {
    for (const link of content.links) {
      expect(link.href).toMatch(/^https:\/\//);
    }
    for (const project of content.projects) {
      if (project.href) expect(project.href).toMatch(/^https:\/\//);
    }
  });

  it('has experience, skills and projects with content', () => {
    expect(content.experience.length).toBeGreaterThanOrEqual(2);
    for (const role of content.experience) expect(role.highlights.length).toBeGreaterThan(0);
    for (const group of content.skills) expect(group.items.length).toBeGreaterThan(0);
    expect(content.projects.length).toBeGreaterThan(0);
    expect(content.stats.length).toBe(4);
  });

  it('gives every gallery image alt text', () => {
    for (const item of content.gallery) {
      expect(item.alt.trim().length).toBeGreaterThan(10);
      expect(item.label.trim().length).toBeGreaterThan(0);
    }
    expect(content.profile.portraitAlt.trim().length).toBeGreaterThan(10);
  });
});

describe('images', () => {
  it('has a manifest entry for every image the content references', () => {
    const known = new Set(allImageNames());
    for (const name of referencedImages()) expect(known.has(name)).toBe(true);
  });

  it('has every AVIF and WebP file on disk', () => {
    for (const name of allImageNames()) {
      const meta = getImage(name);
      expect(meta.widths.length).toBeGreaterThan(0);
      for (const w of meta.widths) {
        expect(existsSync(path.join(publicDir, imagePath(name, w, 'avif')))).toBe(true);
        expect(existsSync(path.join(publicDir, imagePath(name, w, 'webp')))).toBe(true);
      }
    }
  });

  it('gives opaque images a blur placeholder and transparent cut-outs none', () => {
    for (const name of allImageNames()) {
      const meta = getImage(name);
      if (meta.alpha) {
        // A blurred rectangle behind a cut-out would show through its transparent areas.
        expect(meta.blur, name).toBe('');
      } else {
        expect(meta.blur, name).toMatch(/^data:image\/jpeg;base64,/);
      }
    }
  });

  it('provides a valid srcset for every image', () => {
    for (const name of allImageNames()) {
      expect(imageSrcSet(name, 'webp')).toMatch(/\.webp \d+w/);
      expect(imageSrcSet(name, 'avif')).toMatch(/\.avif \d+w/);
    }
  });

  it('uses transparent cut-outs for the portrait and every moment', () => {
    expect(getImage(content.profile.portrait).alpha).toBe(true);
    for (const item of content.gallery) expect(getImage(item.image).alpha, item.image).toBe(true);
  });
});
