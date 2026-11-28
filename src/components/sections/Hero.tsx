import { content } from '@/content/content';
import styles from './Hero.module.scss';

/** First screen. Pure server-rendered text so it can be the LCP element. 3D is layered in Task 5. */
export function Hero() {
  const { profile } = content;
  return (
    <section id="hero" className={styles.hero} aria-labelledby="hero-title">
      <p className={styles.kicker}>
        {profile.experienceYears} years · {profile.location}
      </p>
      <h1 id="hero-title" className={styles.title}>
        <span className={styles.line}>{profile.role}</span>
      </h1>
      <p className={styles.headline}>{profile.headline}</p>
      <p className={styles.summary}>{profile.summary}</p>

      <a href="#about" className={styles.cue}>
        <span className="sr-only">Scroll to about</span>
        <span aria-hidden="true">Scroll</span>
        <span className={styles.cueLine} aria-hidden="true" />
      </a>
    </section>
  );
}
