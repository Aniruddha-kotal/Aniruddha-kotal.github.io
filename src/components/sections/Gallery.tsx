import type { CSSProperties } from 'react';
import { content } from '@/content/content';
import { getImage } from '@/content/images';
import { Picture } from '@/components/Picture';
import { Section } from '@/components/Section/Section';
import styles from './sections.module.scss';

export function Gallery() {
  return (
    <Section id="gallery" index="05" title="Moments">
      <div className={styles.moments}>
        {content.gallery.map((item, index) => (
          // Each frame's share of the row follows its aspect ratio, so every frame ends up the
          // same height regardless of how wide its artwork is.
          <figure
            key={item.image}
            className={styles.moment}
            style={{ '--aspect': getImage(item.image).aspect } as CSSProperties}
            data-reveal
          >
            <div className={styles.momentGlow} aria-hidden="true" />
            <Picture name={item.image} alt={item.alt} sizes="(min-width: 960px) 38vw, 90vw" />
            <figcaption className={styles.momentLabel}>
              <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              {item.label}
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  );
}
