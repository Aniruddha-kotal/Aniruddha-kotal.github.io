import { content } from '@/content/content';
import { buildJsonLd, jsonLdString } from '@/lib/seo';
import { Hero } from '@/components/sections/Hero';
import { About } from '@/components/sections/About';
import { Experience } from '@/components/sections/Experience';
import { Skills } from '@/components/sections/Skills';
import { Projects } from '@/components/sections/Projects';
import { Gallery } from '@/components/sections/Gallery';
import { Contact } from '@/components/sections/Contact';

export default function Home() {
  return (
    <main id="top" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(buildJsonLd(content)) }}
      />
      <Hero />
      <About />
      <Experience />
      <Skills />
      <Projects />
      <Gallery />
      <Contact />
    </main>
  );
}
