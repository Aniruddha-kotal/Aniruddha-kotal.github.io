'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import styles from './PortraitStage.module.scss';

interface PortraitStageProps {
  children: ReactNode;
  className?: string;
}

interface LayerProps {
  children?: ReactNode;
  /** How far the layer drifts opposite to the cursor, in px. Bigger values feel closer. */
  depth?: number;
  className?: string;
}

/** One depth layer of a stage. Layers with a larger depth move more with the cursor. */
export function Layer({ children, depth = 0, className }: LayerProps) {
  return (
    <div
      className={`${styles.layer} ${className ?? ''}`}
      style={{ '--depth': depth } as CSSProperties}
    >
      {children}
    </div>
  );
}

/**
 * Stacks layers that shift slightly as the cursor moves across the screen, giving a sense of depth
 * (the ring behind, the portrait in front). It only listens while the stage is on screen, and does
 * nothing on touch devices or for reduced-motion users.
 */
export function PortraitStage({ children, className }: PortraitStageProps) {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (!fine || reduced) return;

    let visible = false;
    let frame = 0;
    let pointer = { x: 0, y: 0 };

    const apply = () => {
      frame = 0;
      // -1 to 1 across the whole window, so the effect is gentle and always centred.
      el.style.setProperty('--sx', ((pointer.x / window.innerWidth - 0.5) * 2).toFixed(3));
      el.style.setProperty('--sy', ((pointer.y / window.innerHeight - 0.5) * 2).toFixed(3));
    };
    const onMove = (event: PointerEvent) => {
      if (!visible) return;
      pointer = { x: event.clientX, y: event.clientY };
      if (!frame) frame = requestAnimationFrame(apply);
    };

    const observer = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
    });
    observer.observe(el);
    window.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('pointermove', onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={stage} className={`${styles.stage} ${className ?? ''}`}>
      {children}
    </div>
  );
}
