export interface PixelData {
  data: ArrayLike<number>; // RGBA, 4 bytes per pixel
  width: number;
  height: number;
}

export interface SampleOptions {
  /** Size of the square cell averaged into one potential particle. Higher means fewer particles. */
  stride: number;
  /** Minimum 0..1 average brightness for a cell to become a particle. */
  threshold: number;
  /** World-space height the image is mapped to. Width follows the aspect ratio. */
  worldHeight: number;
  /** How far bright cells are pushed toward the camera. */
  depth: number;
  /** Exponent applied to normalised brightness. Below 1 lifts mid-tones. Default 1. */
  gamma?: number;
  /** Upper bound on particles. Extra cells are dropped at random. Default unlimited. */
  maxCount?: number;
  /** Deterministic random source in [0, 1). Defaults to Math.random. */
  random?: () => number;
}

export interface SampledPoints {
  count: number;
  /** x, y, z per particle (3 floats each). */
  positions: Float32Array;
  /** Normalised 0..1 brightness per particle. */
  brightness: Float32Array;
}

/** Perceived brightness of an RGB pixel, 0..1. */
export function luma(r: number, g: number, b: number): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/** Small seedable PRNG (mulberry32) so the point cloud is identical on every load. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Average brightness of the `size` x `size` block whose top-left corner is (x0, y0). */
function cellBrightness(image: PixelData, x0: number, y0: number, size: number): number {
  const { width, height, data } = image;
  const x1 = Math.min(x0 + size, width);
  const y1 = Math.min(y0 + size, height);
  let sum = 0;
  let n = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * width + x) * 4;
      sum += luma(data[i], data[i + 1], data[i + 2]);
      n++;
    }
  }
  return n === 0 ? 0 : sum / n;
}

/**
 * Converts an image into a cloud of points. The image is split into square cells; every cell whose
 * average brightness is above `threshold` becomes a particle, placed on a plane centred on the
 * origin, with brighter cells pushed toward the viewer. Averaging (instead of picking one pixel)
 * keeps fine detail such as one-pixel mesh lines from being skipped.
 */
export function samplePoints(image: PixelData, options: SampleOptions): SampledPoints {
  const { width, height } = image;
  const { stride, threshold, worldHeight, depth } = options;
  const gamma = options.gamma ?? 1;
  const random = options.random ?? Math.random;

  if (stride < 1) throw new RangeError('stride must be at least 1');
  if (width < 1 || height < 1) throw new RangeError('image must not be empty');

  const worldWidth = worldHeight * (width / height);
  const candidates: Array<[number, number, number]> = []; // x pixel, y pixel, brightness

  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const value = cellBrightness(image, x, y, stride);
      if (value < threshold) continue;
      candidates.push([x + stride / 2, y + stride / 2, value]);
    }
  }

  // Drop random extras so very bright images cannot exceed the particle budget.
  const max = options.maxCount ?? Infinity;
  if (candidates.length > max) {
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    candidates.length = max;
  }

  const positions = new Float32Array(candidates.length * 3);
  const brightness = new Float32Array(candidates.length);

  candidates.forEach(([cx, cy, value], i) => {
    const normalised = Math.min(1, (value - threshold) / (1 - threshold));
    const b = Math.pow(normalised, gamma);
    const jitterX = (random() - 0.5) * stride;
    const jitterY = (random() - 0.5) * stride;

    positions[i * 3] = ((cx + jitterX) / width - 0.5) * worldWidth;
    positions[i * 3 + 1] = (0.5 - (cy + jitterY) / height) * worldHeight;
    positions[i * 3 + 2] = b * depth + (random() - 0.5) * 0.04;
    brightness[i] = b;
  });

  return { count: candidates.length, positions, brightness };
}
