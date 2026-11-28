import manifest from './images.generated.json';
import type { ImageName } from './content';

export interface ImageMeta {
  kind: 'art' | 'photo';
  aspect: number;
  width: number;
  height: number;
  widths: number[];
  /** True for transparent cut-outs. These have no blur placeholder. */
  alpha: boolean;
  /** Tiny blurred preview as a data URI, or an empty string for transparent images. */
  blur: string;
}

const data = manifest as Record<string, ImageMeta>;

export function getImage(name: ImageName): ImageMeta {
  const meta = data[name];
  if (!meta) throw new Error(`Unknown image: ${name}`);
  return meta;
}

export type ImageFormat = 'avif' | 'webp';

export function imagePath(name: ImageName, width: number, format: ImageFormat): string {
  return `/img/${name}-${width}.${format}`;
}

export function imageSrcSet(name: ImageName, format: ImageFormat): string {
  return getImage(name)
    .widths.map((w) => `${imagePath(name, w, format)} ${w}w`)
    .join(', ');
}

export function allImageNames(): ImageName[] {
  return Object.keys(data) as ImageName[];
}
