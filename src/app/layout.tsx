import type { Metadata, Viewport } from 'next';
import { Teko, Audiowide, Electrolize } from 'next/font/google';
import { content } from '@/content/content';
import { OG_IMAGE } from '@/lib/seo';
import { Loader } from '@/components/Loader/Loader';
import { LoaderGate } from '@/components/Loader/LoaderGate';
import { Cursor } from '@/components/Cursor/Cursor';
import { Magnetic } from '@/components/motion/Magnetic';
import { ScrollEffects } from '@/components/motion/ScrollEffects';
import { Nav } from '@/components/Nav/Nav';
import { ScrollProgress } from '@/components/ScrollProgress';
import { SmoothScroll } from '@/components/SmoothScroll';
import './globals.scss';

const teko = Teko({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-teko',
  display: 'swap',
});

const audiowide = Audiowide({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-audiowide',
  display: 'swap',
});

const electrolize = Electrolize({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-electrolize',
  display: 'swap',
});

const { site, profile } = content;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  authors: [{ name: profile.name, url: site.url }],
  creator: profile.name,
  keywords: [
    'software developer',
    'backend engineer',
    'Java developer',
    'Spring Boot',
    'AWS',
    'microservices',
    'portfolio',
    'Hyderabad',
  ],
  alternates: {
    canonical: '/',
    // Lets crawlers and AI agents discover the Markdown version of this page.
    types: { 'text/markdown': '/portfolio.md' },
  },
  openGraph: {
    type: 'website',
    url: '/',
    title: site.title,
    description: site.description,
    locale: 'en_US',
    images: [
      {
        url: OG_IMAGE.path,
        width: OG_IMAGE.width,
        height: OG_IMAGE.height,
        alt: `${profile.role}: ${profile.headline}`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: site.title,
    description: site.description,
    images: [OG_IMAGE.path],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
};

export const viewport: Viewport = {
  themeColor: '#0a0e27',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${teko.variable} ${audiowide.variable} ${electrolize.variable}`}>
      <body>
        <a className="skip-link" href="#top">
          Skip to content
        </a>
        <Loader />
        <LoaderGate />
        <SmoothScroll />
        <ScrollProgress />
        <Nav />
        <Cursor />
        <Magnetic />
        <ScrollEffects />
        {children}
      </body>
    </html>
  );
}
