// Runs before `next build` and `next dev`.
// Generates the AI-readable files from the same src/content/content.ts the website renders, so the
// two can never drift apart:
//   public/llms.txt       short index (https://llmstxt.org)
//   public/llms-full.txt  full portfolio as Markdown
//   public/portfolio.md   same Markdown, for tools that expect a .md file
// Node 22 strips TypeScript types natively, so the .ts sources are imported directly.

import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');

const { content } = await import('../src/content/content.ts');
const { renderLlmsTxt, renderPortfolioMarkdown, AI_FILES } =
  await import('../src/lib/ai/render.ts');

const markdown = renderPortfolioMarkdown(content);
const files = {
  [AI_FILES.index]: renderLlmsTxt(content),
  [AI_FILES.full]: markdown,
  [AI_FILES.markdown]: markdown,
};

// Guard rails: fail the build instead of publishing something wrong.
const problems = [];
for (const [name, text] of Object.entries(files)) {
  if (!text.includes(content.profile.name)) problems.push(`${name}: missing the name`);
  if (/8918086150|\+91\s?8918/.test(text)) problems.push(`${name}: contains a phone number`);
  if (text.length < 300) problems.push(`${name}: suspiciously short (${text.length} chars)`);
}
if (problems.length > 0) {
  console.error('[prebuild] AI files failed validation:\n - ' + problems.join('\n - '));
  process.exit(1);
}

mkdirSync(publicDir, { recursive: true });
for (const [name, text] of Object.entries(files)) {
  writeFileSync(path.join(publicDir, name), text.endsWith('\n') ? text : `${text}\n`, 'utf8');
}
console.log(
  `[prebuild] wrote ${Object.keys(files).join(', ')} (${markdown.length} chars of portfolio Markdown)`,
);
