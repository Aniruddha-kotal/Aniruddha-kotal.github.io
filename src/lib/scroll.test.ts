import type Lenis from 'lenis';
import { getLenis, scrollToId, setLenis } from './scroll';
import { DESKTOP, REDUCED, mockMatchMedia } from '@/test-utils';

function section(id: string, top: number) {
  const el = document.createElement('section');
  el.id = id;
  el.getBoundingClientRect = () => ({ top, left: 0, width: 100, height: 100 }) as DOMRect;
  el.scrollIntoView = vi.fn();
  document.body.appendChild(el);
  return el;
}

describe('scrollToId', () => {
  afterEach(() => {
    setLenis(null);
    document.body.innerHTML = '';
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
  });

  it('gives Lenis an absolute position from the real scroll offset, not the element', () => {
    mockMatchMedia(DESKTOP);
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 584 });
    section('contact', 7613); // 7613 below the viewport top + 584 scrolled = 8197 on the page
    const scrollTo = vi.fn();
    setLenis({ scrollTo } as unknown as Lenis);

    scrollToId('contact');

    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo.mock.calls[0][0]).toBe(8197);
    expect(typeof scrollTo.mock.calls[0][0]).toBe('number');
  });

  it('falls back to native smooth scrolling when Lenis is not running', () => {
    mockMatchMedia(DESKTOP);
    const el = section('about', 500);
    scrollToId('about');
    expect(el.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  });

  it('scrolls instantly when the user prefers reduced motion', () => {
    mockMatchMedia(REDUCED);
    const el = section('about', 500);
    scrollToId('about');
    expect(el.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
  });

  it('ignores unknown ids', () => {
    const scrollTo = vi.fn();
    setLenis({ scrollTo } as unknown as Lenis);
    expect(() => scrollToId('nope')).not.toThrow();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('exposes the current Lenis instance', () => {
    const fake = {} as Lenis;
    setLenis(fake);
    expect(getLenis()).toBe(fake);
    setLenis(null);
    expect(getLenis()).toBeNull();
  });
});
