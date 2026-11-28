'use client';

import { useEffect } from 'react';
import { prefersReducedMotion } from '@/lib/scroll';

/**
 * Scroll-driven effects, all through GSAP ScrollTrigger:
 *  - `[data-reveal]`: fades and lifts into place as it enters the viewport, staggered in batches.
 *  - `[data-parallax="n"]`: drifts vertically by up to n percent of its own height while its
 *    `[data-parallax-root]` (or parent) scrolls through the viewport.
 * Everything is visible by default, so the page works without JavaScript. Skipped entirely for
 * users who prefer reduced motion.
 */
export function ScrollEffects() {
  useEffect(() => {
    if (prefersReducedMotion()) return;

    let disposed = false;
    let revert: (() => void) | undefined;

    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (disposed) return;
      gsap.registerPlugin(ScrollTrigger);

      const ctx = gsap.context(() => {
        const items = gsap.utils.toArray<HTMLElement>('[data-reveal]');
        const pending = new Set(items);
        const reveal = (targets: HTMLElement[]) =>
          gsap.to(targets, {
            opacity: 1,
            y: 0,
            duration: 0.9,
            ease: 'power3.out',
            stagger: 0.09,
            overwrite: true,
          });

        gsap.set(items, { opacity: 0, y: 40 });
        ScrollTrigger.batch(items, {
          start: 'top 94%',
          once: true,
          onEnter: (batch) => {
            batch.forEach((el) => pending.delete(el as HTMLElement));
            reveal(batch as HTMLElement[]);
          },
        });

        // Safety net: content near the very bottom of the page may never reach the trigger line
        // because the page cannot scroll any further. Reveal whatever is left near the end.
        ScrollTrigger.create({
          start: () => ScrollTrigger.maxScroll(window) - 160,
          end: 'max',
          once: true,
          onEnter: () => {
            if (pending.size === 0) return;
            reveal([...pending]);
            pending.clear();
          },
        });

        for (const el of gsap.utils.toArray<HTMLElement>('[data-parallax]')) {
          const amount = parseFloat(el.dataset.parallax ?? '8') || 8;
          const root = el.closest<HTMLElement>('[data-parallax-root]') ?? el.parentElement ?? el;
          gsap.fromTo(
            el,
            { yPercent: -amount, scale: 1.2 },
            {
              yPercent: amount,
              scale: 1.2,
              ease: 'none',
              scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: true },
            },
          );
        }
      });

      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener('load', refresh, { once: true });
      revert = () => {
        window.removeEventListener('load', refresh);
        ctx.revert();
      };
    })();

    return () => {
      disposed = true;
      revert?.();
    };
  }, []);

  return null;
}
