// Shared helpers for component tests (jsdom has no matchMedia or IntersectionObserver).

export function mockMatchMedia(matching: (query: string) => boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: matching(query),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
      onchange: null,
    }),
  });
}

/** Desktop with a mouse and no motion preference. */
export const DESKTOP = (query: string) =>
  query.includes('hover: hover') || query.includes('pointer: fine');

/** Touch device. */
export const TOUCH = (query: string) => query.includes('pointer: coarse');

/** Desktop, but the user prefers reduced motion. */
export const REDUCED = (query: string) =>
  query.includes('prefers-reduced-motion') || DESKTOP(query);

type ObserverCallback = (entries: Array<{ isIntersecting: boolean }>) => void;

export class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  callback: ObserverCallback;
  disconnected = false;
  observed: Element[] = [];

  constructor(callback: ObserverCallback) {
    this.callback = callback;
    FakeIntersectionObserver.instances.push(this);
  }
  observe(element: Element) {
    this.observed.push(element);
  }
  unobserve() {}
  disconnect() {
    this.disconnected = true;
  }
  trigger(isIntersecting = true) {
    this.callback([{ isIntersecting }]);
  }
}

export function installFakeIntersectionObserver(): void {
  FakeIntersectionObserver.instances = [];
  Object.defineProperty(window, 'IntersectionObserver', {
    configurable: true,
    writable: true,
    value: FakeIntersectionObserver,
  });
}
