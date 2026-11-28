// Renders the site content as Markdown for LLMs and search engines.
// Written with erasable TypeScript only (type imports, no enums) so Node can run it directly
// from scripts/prebuild.mjs, using the exact same content.ts as the website.

import type { Content } from '../../content/content';

const absolute = (base: string, path: string) => `${base.replace(/\/$/, '')}${path}`;

export const AI_FILES = {
  index: '/llms.txt',
  full: '/llms-full.txt',
  markdown: '/portfolio.md',
} as const;

/** The complete portfolio as one Markdown document. Served as /portfolio.md and /llms-full.txt. */
export function renderPortfolioMarkdown(c: Content): string {
  const { profile, site } = c;
  const lines: string[] = [];
  const push = (...items: string[]) => lines.push(...items);

  push(`# ${profile.name}`, '');
  push(`**${profile.role}** · ${profile.headline}`, '');
  push(`Based in ${profile.location} · ${profile.experienceYears} years of experience`, '');
  push(`> ${profile.summary}`, '');

  push('## Contact', '');
  push(`- Email: ${profile.email}`);
  for (const link of c.links) push(`- ${link.label}: ${link.href}`);
  push(`- Resume (PDF): ${absolute(site.url, profile.resumePath)}`);
  push(`- Website: ${site.url}/`, '');

  push('## About', '');
  for (const paragraph of profile.about) push(paragraph, '');

  push('## Key numbers', '');
  for (const stat of c.stats) push(`- ${stat.value}${stat.suffix} ${stat.label}`);
  push('');

  push('## Work experience', '');
  for (const role of c.experience) {
    push(`### ${role.title}, ${role.company} (${role.location})`, '', `${role.period}`, '');
    for (const highlight of role.highlights) push(`- ${highlight}`);
    push('');
  }

  push('## Technical skills', '');
  for (const group of c.skills) push(`- **${group.group}:** ${group.items.join(', ')}`);
  push('');

  push('## Projects', '');
  for (const project of c.projects) {
    push(`### ${project.name}`, '', `${project.period} · ${project.stack.join(', ')}`, '');
    push(project.summary, '');
    if (project.href) push(`${project.hrefLabel ?? 'Link'}: ${project.href}`, '');
  }

  push('## Education', '');
  for (const e of c.education) push(`- ${e.degree}, ${e.school} (${e.period}). ${e.note}.`);
  push('');

  push('## Achievements and certifications', '');
  for (const a of c.achievements) push(`- ${a}`);
  push('');

  push('## Availability', '', `Open to software developer roles. Contact: ${profile.email}`, '');

  return lines.join('\n');
}

/** The short index following the llms.txt convention (https://llmstxt.org). */
export function renderLlmsTxt(c: Content): string {
  const { profile, site } = c;
  const lines: string[] = [];

  lines.push(`# ${profile.name}`, '');
  lines.push(
    `> ${profile.role} with ${profile.experienceYears} years of experience. ${profile.headline}. Based in ${profile.location}.`,
    '',
  );
  lines.push(
    'Personal portfolio. The sections below link to machine-readable versions of the same content that appears on the website.',
    '',
  );

  lines.push('## Portfolio content', '');
  lines.push(
    `- [Full portfolio in Markdown](${absolute(site.url, AI_FILES.markdown)}): experience, skills, projects, education and contact details in one document`,
  );
  lines.push(
    `- [Full context for LLMs](${absolute(site.url, AI_FILES.full)}): identical to the Markdown portfolio`,
  );
  lines.push(`- [Website](${site.url}/): the human-facing portfolio`, '');

  lines.push('## Profiles', '');
  for (const link of c.links) lines.push(`- [${link.label}](${link.href})`);
  lines.push('');

  lines.push('## Optional', '');
  lines.push(`- [Resume (PDF)](${absolute(site.url, profile.resumePath)})`);
  lines.push(`- Email: ${profile.email}`, '');

  return lines.join('\n');
}
