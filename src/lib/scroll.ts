import type Lenis from 'lenis';

let instance: Lenis | null = null;

export function setLenis(lenis: Lenis | null): void {
  instance = lenis;
}

export function getLenis(): Lenis | null {
  return instance;
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Scrolls to a section by id. Uses Lenis when it is running, otherwise the browser's native
 * smooth scroll (instant under reduced motion).
 */
export function scrollToId(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  if (instance) {
    // Pass an absolute position, not the element. Given an element, Lenis adds its own cached
    // scroll value to the element's rect, which is stale if the page was just scrolled natively
    // (touch, keyboard, scrollIntoView) and sends the page to the wrong place.
    const top = el.getBoundingClientRect().top + window.scrollY;
    instance.scrollTo(top, { duration: 1.4 });
    return;
  }
  el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
}
