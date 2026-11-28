import { content } from '@/content/content';
import { Picture } from '@/components/Picture';
import { Section } from '@/components/Section/Section';
import styles from './sections.module.scss';

export function Gallery() {
  return (
    <Section id="gallery" index="05" title="Moments">
      <div className={styles.gallery}>
        {content.gallery.map((item, index) => (
          <figure key={item.image} className={styles.shot} data-reveal data-parallax-root>
            <Picture
              name={item.image}
              alt={item.alt}
              sizes="(min-width: 960px) 20vw, 45vw"
              parallax={6 + (index % 2) * 3}
            />
          </figure>
        ))}
      </div>
    </Section>
  );
}
