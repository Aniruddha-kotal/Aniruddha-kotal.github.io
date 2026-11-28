import { act } from 'react';
import { render } from '@testing-library/react';
import { Magnetic } from './Magnetic';
import { DESKTOP, REDUCED, TOUCH, mockMatchMedia } from '@/test-utils';

function makeButton() {
  const el = document.createElement('a');
  el.setAttribute('data-magnetic', '');
  el.getBoundingClientRect = () =>
    ({ left: 100, top: 100, width: 100, height: 40, right: 200, bottom: 140 }) as DOMRect;
  document.body.appendChild(el);
  return el;
}

function pointer(x: number, y: number) {
  window.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: y }));
}

async function frames(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe('Magnetic', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('pulls a nearby element toward the pointer', async () => {
    mockMatchMedia(DESKTOP);
    const el = makeButton();
    render(<Magnetic />);

    pointer(210, 130); // just right of the element
    await frames(400);

    expect(el.style.transform).toMatch(/translate3d\(/);
    const x = parseFloat(el.style.transform.match(/translate3d\(([-\d.]+)px/)![1]);
    expect(x).toBeGreaterThan(0);
  });

  it('leaves faraway elements alone', async () => {
    mockMatchMedia(DESKTOP);
    const el = makeButton();
    render(<Magnetic />);
    pointer(900, 700);
    await frames(400);
    expect(el.style.transform).toBe('');
  });

  it('releases the element when the pointer leaves the window', async () => {
    mockMatchMedia(DESKTOP);
    const el = makeButton();
    render(<Magnetic />);
    pointer(210, 130);
    await frames(300);
    expect(el.style.transform).not.toBe('');

    act(() => {
      document.dispatchEvent(new Event('pointerleave'));
    });
    await frames(1500);
    expect(el.style.transform).toBe('');
  });

  it('does nothing on touch devices', async () => {
    mockMatchMedia(TOUCH);
    const el = makeButton();
    render(<Magnetic />);
    pointer(210, 130);
    await frames(400);
    expect(el.style.transform).toBe('');
  });

  it('does nothing when reduced motion is requested', async () => {
    mockMatchMedia(REDUCED);
    const el = makeButton();
    render(<Magnetic />);
    pointer(210, 130);
    await frames(400);
    expect(el.style.transform).toBe('');
  });

  it('clears any transform on unmount', async () => {
    mockMatchMedia(DESKTOP);
    const el = makeButton();
    const { unmount } = render(<Magnetic />);
    pointer(210, 130);
    await frames(300);
    unmount();
    expect(el.style.transform).toBe('');
  });
});
