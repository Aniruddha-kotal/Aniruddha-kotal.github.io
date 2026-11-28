import type { CSSProperties } from 'react';
import type { ImageName } from '@/content/content';
import { getImage, imagePath, imageSrcSet } from '@/content/images';

interface PictureProps {
  name: ImageName;
  alt: string;
  /** CSS `sizes` hint so the browser picks the smallest sufficient file. */
  sizes?: string;
  /** Set true only for the single LCP image. */
  priority?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Percent of the image height it drifts while scrolling (needs <ScrollEffects />). */
  parallax?: number;
}

/**
 * Renders a pre-optimised image (AVIF, then WebP fallback) with intrinsic dimensions to prevent
 * layout shift and a tiny blurred placeholder behind it while the file loads.
 */
export function Picture({
  name,
  alt,
  sizes = '(min-width: 960px) 40vw, 100vw',
  priority = false,
  className,
  style,
  parallax,
}: PictureProps) {
  const meta = getImage(name);
  const largest = meta.widths[meta.widths.length - 1];

  return (
    <picture>
      <source type="image/avif" srcSet={imageSrcSet(name, 'avif')} sizes={sizes} />
      <source type="image/webp" srcSet={imageSrcSet(name, 'webp')} sizes={sizes} />
      <img
        src={imagePath(name, largest, 'webp')}
        width={meta.width}
        height={meta.height}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        className={className}
        data-parallax={parallax}
        style={{
          // A blurred placeholder behind a transparent cut-out would show as a visible rectangle.
          ...(meta.blur ? { backgroundImage: `url(${meta.blur})`, backgroundSize: 'cover' } : {}),
          width: '100%',
          height: 'auto',
          ...style,
        }}
      />
    </picture>
  );
}
