import type { Content } from '@/content/content';

/** Crawlers that fetch pages for search and for AI answers. All are explicitly welcome. */
export const AI_CRAWLERS = [
  'GPTBot',
  'ChatGPT-User',
  'OAI-SearchBot',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
] as const;

export const OG_IMAGE = { path: '/og.png', width: 1200, height: 630 } as const;

/** schema.org ProfilePage describing the person, for Google and other structured-data readers. */
export function buildJsonLd(c: Content) {
  const { profile, site } = c;
  const base = site.url.replace(/\/$/, '');
  const current = c.experience[0];

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${base}/#profile`,
    url: `${base}/`,
    name: site.title,
    description: site.description,
    inLanguage: site.locale,
    mainEntity: {
      '@type': 'Person',
      '@id': `${base}/#person`,
      name: profile.name,
      jobTitle: profile.role,
      description: profile.summary,
      url: `${base}/`,
      email: `mailto:${profile.email}`,
      image: `${base}${OG_IMAGE.path}`,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Hyderabad',
        addressCountry: 'IN',
      },
      worksFor: { '@type': 'Organization', name: current.company },
      alumniOf: c.education.map((e) => ({ '@type': 'CollegeOrUniversity', name: e.school })),
      knowsAbout: c.skills.flatMap((group) => group.items),
      sameAs: c.links.map((link) => link.href),
    },
  };
}

/**
 * Serialises JSON-LD for a <script> tag. A literal "</script>" or "<!--" inside a string would end
 * the tag early, so "<" is escaped.
 */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
