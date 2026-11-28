import type { ImageName } from '@/content/content';
import { Picture } from '@/components/Picture';
import styles from './BackdropArt.module.scss';

interface BackdropArtProps {
  name: ImageName;
  side: 'left' | 'right';
  /** Overall opacity, 0 to 1. Keep low so text stays readable. */
  opacity?: number;
}

/**
 * Decorative, tinted artwork that fades into the page behind a section. Hidden from assistive
 * technology, and it moves slowly with scroll (parallax) when motion is allowed.
 */
export function BackdropArt({ name, side, opacity = 0.35 }: BackdropArtProps) {
  return (
    <div
      className={`${styles.backdrop} ${side === 'left' ? styles.left : styles.right}`}
      style={{ opacity }}
      aria-hidden="true"
      data-parallax-root
    >
      <Picture
        name={name}
        alt=""
        sizes="(min-width: 960px) 40vw, 80vw"
        parallax={6}
        style={{ height: '100%', objectFit: 'cover' }}
      />
    </div>
  );
}
