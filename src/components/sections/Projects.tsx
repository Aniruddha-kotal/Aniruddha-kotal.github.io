import { content } from '@/content/content';
import { ArrowUpRight } from 'lucide-react';
import { TiltCard } from '@/components/motion/TiltCard';
import { Section } from '@/components/Section/Section';
import styles from './sections.module.scss';

export function Projects() {
  return (
    <Section id="projects" index="04" title="Projects">
      <div className={styles.projectGrid}>
        {content.projects.map((project, index) => (
          <TiltCard key={project.name} className={styles.card}>
            <p className={styles.cardIndex}>{String(index + 1).padStart(2, '0')}</p>
            <h3 className={styles.cardTitle}>{project.name}</h3>
            <p className={styles.cardMeta}>{project.period}</p>
            <p>{project.summary}</p>
            <ul className={styles.chips}>
              {project.stack.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            {project.href && (
              <a
                data-magnetic
                href={project.href}
                className={styles.cardLink}
                target="_blank"
                rel="noreferrer noopener"
              >
                {project.hrefLabel ?? 'View project'}
                <ArrowUpRight size={14} aria-hidden="true" strokeWidth={1.75} />
              </a>
            )}
          </TiltCard>
        ))}
      </div>
    </Section>
  );
}
