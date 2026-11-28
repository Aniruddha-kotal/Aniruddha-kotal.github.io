'use client';

import { useEffect } from 'react';
import { onReady } from '@/lib/ready';
import { prefersReducedMotion, scrollToId, setLenis } from '@/lib/scroll';

/**
 * Starts Lenis smooth scrolling and drives it from GSAP's ticker so ScrollTrigger animations stay
 * in sync with the scroll position. Libraries are imported dynamically so they stay out of the
 * critical path. Skipped entirely when the user prefers reduced motion.
 */
export function SmoothScroll() {
  // Any in-page `#anchor` link (hero buttons, footer links) scrolls smoothly, not just the nav.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
      const id = link?.getAttribute('href')?.slice(1);
      const target = id ? document.getElementById(id) : null;
      if (!id || !target) return;
      event.preventDefault();
      scrollToId(id);
      // Native anchors also move keyboard focus. Do the same for targets that can take it.
      if (target.hasAttribute('tabindex')) target.focus({ preventScroll: true });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    let disposed = false;
    let teardown: (() => void) | undefined;

    (async () => {
      const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([
        import('lenis'),
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (disposed) return;

      gsap.registerPlugin(ScrollTrigger);

      const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      setLenis(lenis);

      // Hold the page still while the loader is showing.
      lenis.stop();
      const cancelReady = onReady(() => lenis.start());

      lenis.on('scroll', ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      teardown = () => {
        cancelReady();
        gsap.ticker.remove(tick);
        lenis.destroy();
        setLenis(null);
      };
    })();

    return () => {
      disposed = true;
      teardown?.();
    };
  }, []);

  return null;
}
