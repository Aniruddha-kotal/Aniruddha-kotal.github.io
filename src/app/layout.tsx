import type { Metadata, Viewport } from 'next';
import { Teko, Audiowide, Electrolize } from 'next/font/google';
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

export const metadata: Metadata = {
  title: 'Aniruddha Kotal | Software Developer',
  description:
    'Software developer with 4.5+ years of experience building Java and Spring Boot services on AWS.',
};

export const viewport: Viewport = {
  themeColor: '#0a0e27',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${teko.variable} ${audiowide.variable} ${electrolize.variable}`}>
      <body>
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
