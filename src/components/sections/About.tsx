import { content } from '@/content/content';
import { Picture } from '@/components/Picture';
import { BackdropArt } from '@/components/BackdropArt';
import { Section } from '@/components/Section/Section';
import styles from './sections.module.scss';

export function About() {
  const { profile, stats, backgrounds } = content;
  return (
    <Section id="about" index="01" title="About">
      <BackdropArt name={backgrounds.about} side="right" opacity={0.45} />
      <div className={styles.aboutGrid}>
        <div className={styles.aboutText} data-reveal>
          {profile.about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <figure className={styles.portrait} data-reveal data-parallax-root>
          <Picture
            name={profile.portrait}
            alt={profile.portraitAlt}
            sizes="(min-width: 960px) 28vw, 80vw"
            parallax={4}
          />
        </figure>
      </div>

      <dl className={styles.stats}>
        {stats.map((stat) => (
          <div key={stat.label} className={styles.stat} data-reveal>
            <dt>{stat.label}</dt>
            <dd>
              {stat.value}
              {stat.suffix}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
