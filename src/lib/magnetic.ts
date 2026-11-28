export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MagneticOptions {
  /** Distance from the element's edge, in px, at which the pull starts. */
  radius?: number;
  /** Fraction of the pointer-to-centre distance the element moves. */
  strength?: number;
  /** Largest offset in px on either axis. */
  max?: number;
}

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

/**
 * How far an element should shift toward the pointer. Returns zero when the pointer is farther than
 * `radius` from the element's edge. `box` must be the element's un-shifted position, otherwise the
 * element would chase its own movement.
 */
export function magneticOffset(
  box: Box,
  pointerX: number,
  pointerY: number,
  { radius = 60, strength = 0.28, max = 9 }: MagneticOptions = {},
): { x: number; y: number } {
  const right = box.left + box.width;
  const bottom = box.top + box.height;

  // Distance from the pointer to the nearest edge (zero when the pointer is inside the box).
  const edgeX = Math.max(box.left - pointerX, 0, pointerX - right);
  const edgeY = Math.max(box.top - pointerY, 0, pointerY - bottom);
  if (Math.hypot(edgeX, edgeY) > radius) return { x: 0, y: 0 };

  const centreX = box.left + box.width / 2;
  const centreY = box.top + box.height / 2;
  return {
    x: clamp((pointerX - centreX) * strength, max),
    y: clamp((pointerY - centreY) * strength, max),
  };
}
