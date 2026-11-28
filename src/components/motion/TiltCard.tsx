'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { tiltFromPointer } from '@/lib/tilt';
import styles from './TiltCard.module.scss';

interface TiltCardProps {
  children: ReactNode;
  /** Visual styling of the card (border, background, padding). */
  className?: string;
  /** Maximum rotation in degrees. */
  maxTilt?: number;
}

/**
 * A card that tips toward the cursor, follows it with a cyan glow, and nudges its content the same
 * way. The outer wrapper carries `data-reveal` (GSAP animates its transform), the inner card holds
 * the CSS tilt, so the two never fight over the same `transform`. On touch devices and for
 * reduced-motion users the card is static.
 */
export function TiltCard({ children, className, maxTilt = 6 }: TiltCardProps) {
  const card = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = card.current;
    if (!el) return;
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (!fine || reduced) return;

    let frame = 0;
    let pointer: { x: number; y: number } | null = null;

    const apply = () => {
      frame = 0;
      if (!pointer) return;
      const t = tiltFromPointer(el.getBoundingClientRect(), pointer.x, pointer.y, maxTilt);
      el.style.setProperty('--rx', `${t.rx.toFixed(2)}deg`);
      el.style.setProperty('--ry', `${t.ry.toFixed(2)}deg`);
      el.style.setProperty('--mx', `${t.mx.toFixed(1)}%`);
      el.style.setProperty('--my', `${t.my.toFixed(1)}%`);
      el.style.setProperty('--nx', t.nx.toFixed(3));
      el.style.setProperty('--ny', t.ny.toFixed(3));
    };

    const onMove = (event: PointerEvent) => {
      pointer = { x: event.clientX, y: event.clientY };
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onEnter = () => {
      el.dataset.active = 'true';
    };
    const onLeave = () => {
      pointer = null;
      el.dataset.active = 'false';
      for (const name of ['--rx', '--ry', '--mx', '--my', '--nx', '--ny']) {
        el.style.removeProperty(name);
      }
    };

    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [maxTilt]);

  return (
    <div className={styles.cell} data-reveal>
      <article ref={card} className={`${styles.tilt} ${className ?? ''}`} data-active="false">
        <span className={styles.glow} aria-hidden="true" />
        <div className={styles.inner}>{children}</div>
      </article>
    </div>
  );
}
