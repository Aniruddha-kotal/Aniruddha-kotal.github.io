import { content } from '@/content/content';
import { Picture } from '@/components/Picture';
import { Section } from '@/components/Section/Section';
import styles from './sections.module.scss';

export function About() {
  const { profile, stats } = content;
  return (
    <Section id="about" index="01" title="About">
      <div className={styles.aboutGrid}>
        <div className={styles.aboutText}>
          {profile.about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <figure className={styles.portrait}>
          <Picture
            name={profile.portrait}
            alt={profile.portraitAlt}
            sizes="(min-width: 960px) 28vw, 80vw"
          />
        </figure>
      </div>

      <dl className={styles.stats}>
        {stats.map((stat) => (
          <div key={stat.label} className={styles.stat}>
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
