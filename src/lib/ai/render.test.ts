import { content } from '@/content/content';
import { AI_FILES, renderLlmsTxt, renderPortfolioMarkdown } from './render';

const md = renderPortfolioMarkdown(content);
const llms = renderLlmsTxt(content);

describe('renderPortfolioMarkdown', () => {
  it('starts with the name as the only H1', () => {
    expect(md.startsWith(`# ${content.profile.name}\n`)).toBe(true);
    expect(md.match(/^# /gm)).toHaveLength(1);
  });

  it('includes every role, highlight, project, skill group and achievement', () => {
    for (const role of content.experience) {
      expect(md).toContain(role.company);
      for (const highlight of role.highlights) expect(md).toContain(highlight);
    }
    for (const project of content.projects) {
      expect(md).toContain(project.name);
      expect(md).toContain(project.summary);
    }
    for (const group of content.skills) {
      expect(md).toContain(`**${group.group}:** ${group.items.join(', ')}`);
    }
    for (const achievement of content.achievements) expect(md).toContain(achievement);
    for (const edu of content.education) expect(md).toContain(edu.school);
  });

  it('lists every profile link and an absolute resume URL', () => {
    for (const link of content.links) expect(md).toContain(link.href);
    expect(md).toContain(`${content.site.url}${content.profile.resumePath}`);
    expect(md).toContain(content.profile.email);
  });

  it('formats the key numbers', () => {
    for (const stat of content.stats)
      expect(md).toContain(`${stat.value}${stat.suffix} ${stat.label}`);
  });

  it('never contains a phone number', () => {
    for (const text of [md, llms]) {
      expect(text).not.toMatch(/8918086150/);
      expect(text).not.toMatch(/tel:/);
    }
  });

  it('uses a sensible heading structure (H2 sections, H3 items)', () => {
    const h2 = md.match(/^## .+$/gm) ?? [];
    expect(h2).toEqual(
      expect.arrayContaining([
        '## Contact',
        '## About',
        '## Work experience',
        '## Technical skills',
        '## Projects',
        '## Education',
      ]),
    );
    expect(md).not.toMatch(/^#### /m);
  });

  it('is deterministic', () => {
    expect(renderPortfolioMarkdown(content)).toBe(md);
  });
});

describe('renderLlmsTxt', () => {
  it('follows the llms.txt shape: H1, blockquote summary, H2 sections of link lists', () => {
    const lines = llms.split('\n');
    expect(lines[0]).toBe(`# ${content.profile.name}`);
    expect(lines.find((l) => l.startsWith('> '))).toBeDefined();
    expect(llms.match(/^# /gm)).toHaveLength(1);
    expect(llms.match(/^## /gm)!.length).toBeGreaterThanOrEqual(2);
  });

  it('links to the Markdown and full-context files with absolute URLs', () => {
    expect(llms).toContain(`](${content.site.url}${AI_FILES.markdown})`);
    expect(llms).toContain(`](${content.site.url}${AI_FILES.full})`);
  });

  it('only uses absolute https links', () => {
    const urls = [...llms.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(4);
    for (const url of urls) expect(url).toMatch(/^https:\/\//);
  });

  it('is much shorter than the full document', () => {
    expect(llms.length).toBeLessThan(md.length / 2);
  });
});
