'use client';

import { useEffect, useRef } from 'react';
import styles from './Cursor.module.scss';

const INTERACTIVE = 'a, button, [data-cursor], [data-magnetic]';

/**
 * Cyan dot plus a trailing ring that grows over links and buttons. Only used with a fine pointer
 * (mouse or trackpad) and when motion is allowed; touch devices and reduced-motion users keep the
 * normal cursor. The native cursor is hidden only while this one is active.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const dotEl = dot.current;
    const ringEl = ring.current;
    if (!fine || reduced || !dotEl || !ringEl) return;

    const html = document.documentElement;
    html.classList.add('has-cursor');

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let visible = false;
    let frame = 0;
    let last = performance.now();

    const show = (value: boolean) => {
      if (visible === value) return;
      visible = value;
      dotEl.dataset.visible = String(value);
      ringEl.dataset.visible = String(value);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const ease = 1 - Math.exp(-dt * 14);
      ringX += (targetX - ringX) * ease;
      ringY += (targetY - ringY) * ease;

      dotEl.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
      ringEl.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;

      const still = Math.abs(targetX - ringX) < 0.1 && Math.abs(targetY - ringY) < 0.1;
      frame = still ? 0 : requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      if (!visible) {
        ringX = targetX = event.clientX;
        ringY = targetY = event.clientY;
        show(true);
      }
      targetX = event.clientX;
      targetY = event.clientY;
      kick();
    };

    const onOver = (event: PointerEvent) => {
      const el = event.target instanceof Element ? event.target.closest(INTERACTIVE) : null;
      ringEl.dataset.state = el ? 'link' : 'idle';
      dotEl.dataset.state = el ? 'link' : 'idle';
    };
    const onDown = () => {
      ringEl.dataset.pressed = 'true';
    };
    const onUp = () => {
      ringEl.dataset.pressed = 'false';
    };
    const onLeave = () => show(false);

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    document.addEventListener('pointerleave', onLeave);

    return () => {
      html.classList.remove('has-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <div ref={ring} className={styles.ring} data-visible="false" aria-hidden="true" />
      <div ref={dot} className={styles.dot} data-visible="false" aria-hidden="true" />
    </>
  );
}
