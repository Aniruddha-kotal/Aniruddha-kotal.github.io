import { content } from '@/content/content';
import { Section } from '@/components/Section/Section';
import styles from './sections.module.scss';

export function Experience() {
  return (
    <Section id="experience" index="02" title="Experience">
      <ol className={styles.timeline}>
        {content.experience.map((role) => (
          <li key={role.company} className={styles.role} data-reveal>
            <div className={styles.roleMeta}>
              <p className={styles.period}>{role.period}</p>
              <p className={styles.where}>{role.location}</p>
            </div>
            <div>
              <h3 className={styles.roleTitle}>
                {role.title} <span>@ {role.company}</span>
              </h3>
              <ul className={styles.bullets}>
                {role.highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
