import type { ReactNode } from 'react';
import { TextReveal } from '@/components/motion/TextReveal';
import styles from './Section.module.scss';

interface SectionProps {
  id: string;
  /** Two-digit section number shown next to the title, for example "01". */
  index: string;
  title: string;
  children: ReactNode;
  className?: string;
}

/** Consistent wrapper for every content section: anchor id, numbered heading, spacing. */
export function Section({ id, index, title, children, className }: SectionProps) {
  return (
    <section
      id={id}
      className={`${styles.section} ${className ?? ''}`}
      aria-labelledby={`${id}-title`}
    >
      <header className={styles.head} data-reveal>
        <span className={styles.index} aria-hidden="true">
          {index}
        </span>
        <h2 id={`${id}-title`} className={styles.title}>
          <TextReveal text={title} />
        </h2>
        <span className={styles.rule} aria-hidden="true" />
      </header>
      {children}
    </section>
  );
}
