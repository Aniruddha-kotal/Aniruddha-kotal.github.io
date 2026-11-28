import { content } from '@/content/content';
import { TextReveal } from '@/components/motion/TextReveal';
import { ArrowDown, Download } from 'lucide-react';
import { ButtonLink } from '@/components/ButtonLink';
import { HeroScene } from './HeroScene';
import styles from './Hero.module.scss';

/**
 * First screen. The text is plain server-rendered HTML so it is the LCP element and paints without
 * any JavaScript. The WebGL particle face loads later, behind it (see HeroScene).
 */
export function Hero() {
  const { profile } = content;
  return (
    <section id="hero" className={styles.hero} aria-labelledby="hero-title">
      <HeroScene />

      <div className={styles.content}>
        <p className={styles.kicker}>
          {profile.experienceYears} years · {profile.location}
        </p>
        <h1 id="hero-title" className={styles.title}>
          <TextReveal className={styles.line} text={profile.role} trigger="ready" />
        </h1>
        <p className={styles.headline}>{profile.headline}</p>
        <p className={styles.summary}>{profile.summary}</p>
        <div className={styles.actions}>
          <ButtonLink href={profile.resumePath} download>
            <Download size={16} aria-hidden="true" strokeWidth={1.75} />
            Download resume
          </ButtonLink>
          <ButtonLink href="#contact" variant="ghost">
            Get in touch
            <ArrowDown size={16} aria-hidden="true" strokeWidth={1.75} />
          </ButtonLink>
        </div>
      </div>

      <a href="#about" className={styles.cue}>
        <span className="sr-only">Scroll to about</span>
        <span aria-hidden="true">Scroll</span>
        <span className={styles.cueLine} aria-hidden="true" />
      </a>
    </section>
  );
}
