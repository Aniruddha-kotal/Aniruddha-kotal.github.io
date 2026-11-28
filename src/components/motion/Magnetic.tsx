'use client';

import { useEffect } from 'react';
import { magneticOffset } from '@/lib/magnetic';

const SELECTOR = '[data-magnetic]';

interface State {
  x: number;
  y: number;
  tx: number;
  ty: number;
}

/**
 * Global controller: any element with `data-magnetic` drifts toward the cursor when it is close.
 * One window listener and one animation loop serve every element. Does nothing on touch devices or
 * when the user prefers reduced motion.
 */
export function Magnetic() {
  useEffect(() => {
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (!fine || reduced) return;

    const states = new WeakMap<HTMLElement, State>();
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;

    const stateFor = (el: HTMLElement): State => {
      let s = states.get(el);
      if (!s) {
        s = { x: 0, y: 0, tx: 0, ty: 0 };
        states.set(el, s);
      }
      return s;
    };

    const loop = () => {
      frame = 0;
      let moving = false;

      document.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => {
        const s = stateFor(el);
        if (pointer) {
          const rect = el.getBoundingClientRect();
          // Remove the shift we applied so we measure the element's resting position.
          const target = magneticOffset(
            {
              left: rect.left - s.x,
              top: rect.top - s.y,
              width: rect.width,
              height: rect.height,
            },
            pointer.x,
            pointer.y,
          );
          s.tx = target.x;
          s.ty = target.y;
        } else {
          s.tx = 0;
          s.ty = 0;
        }

        s.x += (s.tx - s.x) * 0.18;
        s.y += (s.ty - s.y) * 0.18;

        const settled =
          Math.abs(s.tx - s.x) < 0.05 && Math.abs(s.ty - s.y) < 0.05 && s.tx === 0 && s.ty === 0;
        if (settled) {
          if (el.style.transform) el.style.transform = '';
          s.x = 0;
          s.y = 0;
        } else {
          el.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0)`;
          moving = true;
        }
      });

      // Only keep running while something is displaced; a pointer move restarts the loop.
      if (moving) frame = requestAnimationFrame(loop);
    };

    const kick = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };
    const onMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      kick();
    };
    const onLeave = () => {
      pointer = null;
      kick();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
      document.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => (el.style.transform = ''));
    };
  }, []);

  return null;
}
