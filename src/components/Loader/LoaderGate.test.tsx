import { render } from '@testing-library/react';
import { act } from 'react';
import { LoaderGate, MIN_LOADER_MS, MAX_LOADER_MS } from './LoaderGate';
import { READY_EVENT, isReady, onReady } from '@/lib/ready';
import { DESKTOP, REDUCED, mockMatchMedia } from '@/test-utils';

describe('LoaderGate', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockMatchMedia(DESKTOP);
    delete document.documentElement.dataset.ready;
  });

  afterEach(() => {
    vi.useRealTimers();
    mockMatchMedia(REDUCED);
  });

  it('does not mark the page ready before the minimum display time', async () => {
    render(<LoaderGate />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(MIN_LOADER_MS - 100);
    });
    expect(isReady()).toBe(false);
  });

  it('marks the page ready and fires the event after the minimum time', async () => {
    const handler = vi.fn();
    window.addEventListener(READY_EVENT, handler, { once: true });
    render(<LoaderGate />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(MIN_LOADER_MS + 50);
    });
    expect(isReady()).toBe(true);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('still becomes ready if fonts never resolve (hard cap)', async () => {
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { ready: new Promise(() => {}) },
    });
    render(<LoaderGate />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(MAX_LOADER_MS + 50);
    });
    expect(isReady()).toBe(true);
    Reflect.deleteProperty(document, 'fonts');
  });

  it('uses a much shorter minimum when the user prefers reduced motion', async () => {
    mockMatchMedia(REDUCED);
    render(<LoaderGate />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(isReady()).toBe(true);
  });

  it('does nothing after unmount', async () => {
    const { unmount } = render(<LoaderGate />);
    unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(MAX_LOADER_MS + 50);
    });
    expect(isReady()).toBe(false);
  });
});

describe('onReady', () => {
  beforeEach(() => {
    delete document.documentElement.dataset.ready;
  });

  it('runs immediately when already ready', () => {
    document.documentElement.dataset.ready = 'true';
    const cb = vi.fn();
    onReady(cb);
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('waits for the ready event, and can be cancelled', () => {
    const cb = vi.fn();
    const cancel = onReady(cb);
    expect(cb).not.toHaveBeenCalled();
    cancel();
    window.dispatchEvent(new Event(READY_EVENT));
    expect(cb).not.toHaveBeenCalled();

    const cb2 = vi.fn();
    onReady(cb2);
    window.dispatchEvent(new Event(READY_EVENT));
    expect(cb2).toHaveBeenCalledTimes(1);
  });
});
