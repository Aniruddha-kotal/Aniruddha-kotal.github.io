import { content } from '@/content/content';
import { TiltCard } from '@/components/motion/TiltCard';
import { Section } from '@/components/Section/Section';
import styles from './sections.module.scss';

export function Skills() {
  return (
    <Section id="skills" index="03" title="Skills">
      <div className={styles.skillGrid}>
        {content.skills.map((group) => (
          <TiltCard key={group.group} className={styles.card}>
            <h3 className={styles.cardTitle}>{group.group}</h3>
            <ul className={styles.chips}>
              {group.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </TiltCard>
        ))}
      </div>
    </Section>
  );
}
