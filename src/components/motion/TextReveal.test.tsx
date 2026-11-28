import { render, screen, waitFor } from '@testing-library/react';
import { act } from 'react';
import { TextReveal } from './TextReveal';
import { READY_EVENT } from '@/lib/ready';
import {
  DESKTOP,
  FakeIntersectionObserver,
  REDUCED,
  installFakeIntersectionObserver,
  mockMatchMedia,
} from '@/test-utils';

const animate = vi.fn();
const stagger = vi.fn((value: number) => `stagger(${value})`);
const revert = vi.fn();
const splitText = vi.fn();

vi.mock('animejs', () => ({
  animate: (...args: unknown[]) => animate(...args),
  stagger: (...args: [number]) => stagger(...args),
  splitText: (...args: unknown[]) => splitText(...args),
}));

function fakeSplit() {
  const word = document.createElement('span');
  const chars = ['H', 'i'].map((c) => {
    const el = document.createElement('span');
    el.textContent = c;
    return el;
  });
  splitText.mockReturnValue({ words: [word], chars, revert });
  return { word, chars };
}

describe('TextReveal', () => {
  beforeEach(() => {
    animate.mockReset();
    stagger.mockClear();
    revert.mockReset();
    splitText.mockReset();
    delete document.documentElement.dataset.ready;
    installFakeIntersectionObserver();
    mockMatchMedia(DESKTOP);
  });

  it('renders the text as plain visible HTML before any animation', () => {
    fakeSplit();
    render(<TextReveal text="Hello there" />);
    expect(screen.getByText('Hello there')).toBeVisible();
  });

  it('renders the requested element and class', () => {
    fakeSplit();
    const { container } = render(<TextReveal as="p" className="big" text="Hi" />);
    const p = container.querySelector('p');
    expect(p).toHaveClass('big');
  });

  it('does not split or animate when the user prefers reduced motion', async () => {
    mockMatchMedia(REDUCED);
    fakeSplit();
    render(<TextReveal text="Hello" />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(splitText).not.toHaveBeenCalled();
    expect(animate).not.toHaveBeenCalled();
  });

  it('hides the characters, then animates them once scrolled into view', async () => {
    const { chars } = fakeSplit();
    render(<TextReveal text="Hi" trigger="view" />);

    await waitFor(() => expect(splitText).toHaveBeenCalledTimes(1));
    expect(splitText.mock.calls[0][1]).toMatchObject({ chars: true, words: true });
    for (const c of chars) expect(c.style.opacity).toBe('0');
    expect(animate).not.toHaveBeenCalled();

    const observer = FakeIntersectionObserver.instances.at(-1)!;
    act(() => observer.trigger(true));
    expect(animate).toHaveBeenCalledTimes(1);
    expect(animate.mock.calls[0][0]).toBe(chars);
    expect(observer.disconnected).toBe(true);
  });

  it('animates only once even if it enters the view repeatedly', async () => {
    fakeSplit();
    render(<TextReveal text="Hi" />);
    await waitFor(() => expect(splitText).toHaveBeenCalled());
    const observer = FakeIntersectionObserver.instances.at(-1)!;
    act(() => observer.trigger(true));
    act(() => observer.trigger(true));
    expect(animate).toHaveBeenCalledTimes(1);
  });

  it('animates words instead of characters when asked', async () => {
    const { word } = fakeSplit();
    render(<TextReveal text="Hi" by="words" />);
    await waitFor(() => expect(splitText).toHaveBeenCalled());
    expect(splitText.mock.calls[0][1]).toMatchObject({ chars: false });
    act(() => FakeIntersectionObserver.instances.at(-1)!.trigger(true));
    expect(animate.mock.calls[0][0]).toEqual([word]);
  });

  it('waits for the loader when trigger is ready', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    try {
      fakeSplit();
      render(<TextReveal text="Hi" trigger="ready" />);
      await vi.waitFor(() => expect(splitText).toHaveBeenCalled(), { interval: 1 });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });
      expect(animate).not.toHaveBeenCalled();

      act(() => {
        window.dispatchEvent(new Event(READY_EVENT));
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300);
      });
      expect(animate).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('restores the original markup on unmount', async () => {
    fakeSplit();
    const { unmount } = render(<TextReveal text="Hi" />);
    await waitFor(() => expect(splitText).toHaveBeenCalled());
    unmount();
    expect(revert).toHaveBeenCalledTimes(1);
  });
});
