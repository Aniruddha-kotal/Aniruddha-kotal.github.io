import type { Box } from './magnetic';

export interface Tilt {
  /** Rotation around the X axis in degrees (positive tips the top away from the viewer). */
  rx: number;
  /** Rotation around the Y axis in degrees. */
  ry: number;
  /** Pointer position inside the box as a percentage, for the glow's centre. */
  mx: number;
  my: number;
  /** Pointer offset from the centre, normalised to -1..1. Used to shift inner content. */
  nx: number;
  ny: number;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Converts a pointer position into card rotation and glow position. The card tips toward the
 * pointer: pointer on the right edge rotates the right side away, and so on.
 */
export function tiltFromPointer(box: Box, pointerX: number, pointerY: number, maxDeg = 6): Tilt {
  const px = box.width > 0 ? clamp01((pointerX - box.left) / box.width) : 0.5;
  const py = box.height > 0 ? clamp01((pointerY - box.top) / box.height) : 0.5;
  const nx = (px - 0.5) * 2;
  const ny = (py - 0.5) * 2;

  return {
    rx: -ny * maxDeg,
    ry: nx * maxDeg,
    mx: px * 100,
    my: py * 100,
    nx,
    ny,
  };
}
