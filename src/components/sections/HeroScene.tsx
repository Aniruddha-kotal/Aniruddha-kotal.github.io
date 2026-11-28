'use client';

import { useEffect, useRef } from 'react';
import { onReady } from '@/lib/ready';
import { prefersReducedMotion } from '@/lib/scroll';
import styles from './HeroScene.module.scss';

/** High-contrast grayscale made by scripts/optimize-images.mjs. Used only as particle data. */
export const FACE_MASK_URL = '/img/art-face-mask.webp';

type Loader = typeof import('@/lib/three/particleScene');

/** Resolves once the page has loaded and the browser has a quiet moment. */
function whenIdle(): Promise<void> {
  const loaded =
    document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise<void>((resolve) =>
          window.addEventListener('load', () => resolve(), { once: true }),
        );
  return loaded.then(
    () =>
      new Promise<void>((resolve) => {
        if ('requestIdleCallback' in window) {
          window.requestIdleCallback(() => resolve(), { timeout: 1500 });
        } else {
          setTimeout(resolve, 200);
        }
      }),
  );
}

/**
 * Mounts the WebGL particle face behind the hero text. Three.js is imported dynamically after the
 * page is idle, so it never delays first paint or LCP. If WebGL fails the hero stays text-only.
 */
export function HeroScene() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = container.current;
    if (!el) return;

    let disposed = false;
    let scene: Awaited<ReturnType<Loader['createParticleScene']>> | undefined;
    let cancelReady: (() => void) | undefined;

    (async () => {
      await whenIdle();
      if (disposed) return;
      try {
        const { createParticleScene } = await import('@/lib/three/particleScene');
        if (disposed) return;
        const created = await createParticleScene({
          container: el,
          imageUrl: FACE_MASK_URL,
          reducedMotion: prefersReducedMotion(),
        });
        if (disposed) {
          created.dispose();
          return;
        }
        scene = created;
        el.dataset.live = 'true';
        cancelReady = onReady(() => scene?.assemble());
      } catch (error) {
        // No WebGL, blocked canvas or a failed image load: keep the text-only hero.
        console.warn('[hero] 3D scene disabled:', error);
      }
    })();

    return () => {
      disposed = true;
      cancelReady?.();
      scene?.dispose();
    };
  }, []);

  return <div ref={container} className={styles.scene} aria-hidden="true" />;
}
