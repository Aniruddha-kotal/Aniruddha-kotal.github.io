import { content } from '@/content/content';
import { Picture } from '@/components/Picture';
import { HudRings } from '@/components/portrait/HudRings';
import { Layer, PortraitStage } from '@/components/portrait/PortraitStage';
import { Section } from '@/components/Section/Section';
import styles from './sections.module.scss';

export function About() {
  const { profile, stats } = content;
  return (
    <Section id="about" index="01" title="About">
      <div className={styles.aboutGrid}>
        <div className={styles.aboutText} data-reveal>
          {profile.about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <div data-reveal>
          <PortraitStage className={styles.stage}>
            <Layer depth={0}>
              <div className={styles.stageGlow} />
            </Layer>
            <Layer depth={14}>
              <div className={styles.ring}>
                <HudRings labels={profile.hudLabels} idSuffix="about" />
              </div>
            </Layer>
            <Layer depth={30}>
              <div className={styles.cutout}>
                <Picture
                  name={profile.portrait}
                  alt={profile.portraitAlt}
                  sizes="(min-width: 960px) 46vw, 130vw"
                />
              </div>
            </Layer>
          </PortraitStage>
        </div>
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
