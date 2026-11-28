'use client';

import { useEffect, useRef, type ComponentType, type ReactNode, type Ref } from 'react';
import { onReady } from '@/lib/ready';
import { prefersReducedMotion } from '@/lib/scroll';

interface TextRevealProps {
  text: string;
  /** Element to render. Defaults to a span so it can sit inside a heading. */
  as?: 'span' | 'p' | 'div';
  className?: string;
  /** Animate each character or each word. */
  by?: 'chars' | 'words';
  /** `ready` waits for the intro loader (use in the hero). `view` waits until scrolled into view. */
  trigger?: 'ready' | 'view';
  /** Extra delay before the animation starts, in ms. */
  delay?: number;
}

/**
 * Text that animates in with Anime.js. The text is plain, visible HTML on the server and without
 * JavaScript. After hydration it is split, hidden and revealed when its trigger fires. Skipped
 * entirely for users who prefer reduced motion.
 */
export function TextReveal({
  text,
  as = 'span',
  className,
  by = 'chars',
  trigger = 'view',
  delay = 0,
}: TextRevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const { animate, stagger, splitText } = await import('animejs');
      if (cancelled) return;

      const split = splitText(el, { words: true, chars: by === 'chars' });
      const pieces = (by === 'chars' ? split.chars : split.words) as HTMLElement[];
      (split.words as HTMLElement[]).forEach((word) => {
        word.style.display = 'inline-block';
      });
      pieces.forEach((piece) => {
        piece.style.display = 'inline-block';
        piece.style.opacity = '0';
        piece.style.willChange = 'transform, opacity';
      });

      let played = false;
      const play = () => {
        if (played || cancelled) return;
        played = true;
        animate(pieces, {
          opacity: [0, 1],
          translateY: ['0.45em', '0em'],
          duration: 900,
          delay: stagger(by === 'chars' ? 22 : 70, { start: delay }),
          ease: 'outExpo',
          onComplete: () => pieces.forEach((p) => (p.style.willChange = 'auto')),
        });
      };

      let stopTrigger: () => void;
      if (trigger === 'ready') {
        stopTrigger = onReady(() => setTimeout(play, 250));
      } else {
        const observer = new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              play();
              observer.disconnect();
            }
          },
          { threshold: 0.35 },
        );
        observer.observe(el);
        stopTrigger = () => observer.disconnect();
      }

      cleanup = () => {
        stopTrigger();
        split.revert();
      };
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [by, trigger, delay, text]);

  // `as` is always an intrinsic tag name; typed as a component so the shared ref type-checks.
  const Tag = as as unknown as ComponentType<{
    ref?: Ref<HTMLElement>;
    className?: string;
    children?: ReactNode;
  }>;
  return (
    <Tag ref={ref} className={className}>
      {text}
    </Tag>
  );
}
