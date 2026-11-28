import type { MetadataRoute } from 'next';
import { content } from '@/content/content';
import { AI_CRAWLERS } from '@/lib/seo';

export const dynamic = 'force-static';

/** Everything is public. Search and AI crawlers are named explicitly so the intent is clear. */
export default function robots(): MetadataRoute.Robots {
  const base = content.site.url.replace(/\/$/, '');
  return {
    rules: [
      { userAgent: '*', allow: '/' },
      ...AI_CRAWLERS.map((userAgent) => ({ userAgent, allow: '/' })),
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
