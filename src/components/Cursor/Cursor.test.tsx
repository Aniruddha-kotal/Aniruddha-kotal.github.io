import { act } from 'react';
import { render } from '@testing-library/react';
import { Cursor } from './Cursor';
import { DESKTOP, REDUCED, TOUCH, mockMatchMedia } from '@/test-utils';

function move(x: number, y: number) {
  window.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: y, bubbles: true }));
}

describe('Cursor', () => {
  afterEach(() => {
    document.documentElement.classList.remove('has-cursor');
  });

  it('hides the native cursor while active, and restores it on unmount', () => {
    mockMatchMedia(DESKTOP);
    const { unmount } = render(<Cursor />);
    expect(document.documentElement).toHaveClass('has-cursor');
    unmount();
    expect(document.documentElement).not.toHaveClass('has-cursor');
  });

  it('is disabled on touch devices', () => {
    mockMatchMedia(TOUCH);
    render(<Cursor />);
    expect(document.documentElement).not.toHaveClass('has-cursor');
  });

  it('is disabled when the user prefers reduced motion', () => {
    mockMatchMedia(REDUCED);
    render(<Cursor />);
    expect(document.documentElement).not.toHaveClass('has-cursor');
  });

  it('appears on the first pointer move', () => {
    mockMatchMedia(DESKTOP);
    const { container } = render(<Cursor />);
    const parts = container.querySelectorAll('[data-visible]');
    expect(parts).toHaveLength(2);
    for (const el of parts) expect(el).toHaveAttribute('data-visible', 'false');

    act(() => move(120, 80));
    for (const el of parts) expect(el).toHaveAttribute('data-visible', 'true');
  });

  it('is hidden from assistive technology', () => {
    mockMatchMedia(DESKTOP);
    const { container } = render(<Cursor />);
    for (const el of container.querySelectorAll('[data-visible]')) {
      expect(el).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('grows over links and returns to normal elsewhere', () => {
    mockMatchMedia(DESKTOP);
    const link = document.createElement('a');
    link.href = '#x';
    const plain = document.createElement('p');
    document.body.append(link, plain);
    const { container } = render(<Cursor />);
    const ring = container.querySelector('[data-visible]') as HTMLElement;

    act(() => {
      link.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
    });
    expect(ring).toHaveAttribute('data-state', 'link');

    act(() => {
      plain.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
    });
    expect(ring).toHaveAttribute('data-state', 'idle');
    link.remove();
    plain.remove();
  });
});
