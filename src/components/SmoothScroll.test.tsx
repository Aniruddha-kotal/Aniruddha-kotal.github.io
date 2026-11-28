import { fireEvent, render } from '@testing-library/react';
import { SmoothScroll } from './SmoothScroll';

describe('SmoothScroll anchor handling', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <a id="in-page" href="#contact">Get in touch</a>
      <a id="missing" href="#nowhere">Nowhere</a>
      <a id="external" href="https://example.com/#contact">External</a>
      <section id="contact"></section>
    `;
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('smooth-scrolls to an in-page anchor instead of jumping', () => {
    render(<SmoothScroll />);
    const link = document.getElementById('in-page')!;
    const notPrevented = fireEvent.click(link);
    expect(notPrevented).toBe(false); // preventDefault was called
    expect(document.getElementById('contact')!.scrollIntoView).toHaveBeenCalled();
  });

  it('moves keyboard focus to a focusable target, like a native anchor (skip link)', () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<a id="skip" href="#top">Skip</a><main id="top" tabindex="-1"></main>',
    );
    render(<SmoothScroll />);
    fireEvent.click(document.getElementById('skip')!);
    expect(document.activeElement).toBe(document.getElementById('top'));
  });

  it('does not force focus onto targets that are not focusable', () => {
    render(<SmoothScroll />);
    fireEvent.click(document.getElementById('in-page')!);
    expect(document.activeElement).toBe(document.body);
  });

  it('leaves anchors to missing ids and external links alone', () => {
    render(<SmoothScroll />);
    expect(fireEvent.click(document.getElementById('missing')!)).toBe(true);
    expect(fireEvent.click(document.getElementById('external')!)).toBe(true);
    expect(document.getElementById('contact')!.scrollIntoView).not.toHaveBeenCalled();
  });

  it('leaves modified clicks (open in new tab) alone', () => {
    render(<SmoothScroll />);
    const link = document.getElementById('in-page')!;
    expect(fireEvent.click(link, { ctrlKey: true })).toBe(true);
    expect(fireEvent.click(link, { metaKey: true })).toBe(true);
    expect(document.getElementById('contact')!.scrollIntoView).not.toHaveBeenCalled();
  });

  it('stops handling clicks after unmount', () => {
    const { unmount } = render(<SmoothScroll />);
    unmount();
    expect(fireEvent.click(document.getElementById('in-page')!)).toBe(true);
  });
});
