import { render, waitFor } from '@testing-library/react';
import { ScrollEffects } from './ScrollEffects';
import { DESKTOP, REDUCED, mockMatchMedia } from '@/test-utils';

const set = vi.fn();
const to = vi.fn();
const fromTo = vi.fn();
const registerPlugin = vi.fn();
const batch = vi.fn();
const refresh = vi.fn();
const create = vi.fn();
const contextRevert = vi.fn();

vi.mock('gsap', () => {
  const gsap = {
    registerPlugin: (...a: unknown[]) => registerPlugin(...a),
    set: (...a: unknown[]) => set(...a),
    to: (...a: unknown[]) => to(...a),
    fromTo: (...a: unknown[]) => fromTo(...a),
    context: (fn: () => void) => {
      fn();
      return { revert: contextRevert };
    },
    utils: {
      toArray: (selector: string) => Array.from(document.querySelectorAll(selector)),
    },
  };
  return { gsap, default: gsap };
});

vi.mock('gsap/ScrollTrigger', () => ({
  ScrollTrigger: {
    batch: (...a: unknown[]) => batch(...a),
    refresh: (...a: unknown[]) => refresh(...a),
    create: (...a: unknown[]) => create(...a),
    maxScroll: () => 2000,
  },
}));

describe('ScrollEffects', () => {
  beforeEach(() => {
    for (const fn of [set, to, fromTo, registerPlugin, batch, refresh, create, contextRevert])
      fn.mockReset();
    document.body.innerHTML = `
      <h2 data-reveal>Title</h2>
      <p data-reveal>Body</p>
      <figure data-parallax-root><img data-parallax="6" alt="" /></figure>
      <img data-parallax="4" alt="" />
    `;
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('hides reveal targets and animates them in batches when they enter the viewport', async () => {
    mockMatchMedia(DESKTOP);
    render(<ScrollEffects />);
    await waitFor(() => expect(batch).toHaveBeenCalled());

    const targets = set.mock.calls[0][0] as HTMLElement[];
    expect(targets).toHaveLength(2);
    expect(set.mock.calls[0][1]).toMatchObject({ opacity: 0 });

    const options = batch.mock.calls[0][1];
    expect(options.once).toBe(true);
    options.onEnter(targets);
    expect(to).toHaveBeenCalledWith(targets, expect.objectContaining({ opacity: 1, y: 0 }));
  });

  it('reveals leftovers near the page end, which the normal trigger line can never reach', async () => {
    mockMatchMedia(DESKTOP);
    render(<ScrollEffects />);
    await waitFor(() => expect(create).toHaveBeenCalled());

    const targets = set.mock.calls[0][0] as HTMLElement[];
    const options = create.mock.calls[0][0];
    expect(options.start()).toBe(2000 - 160);
    expect(options.end).toBe('max');

    // One element was revealed normally; the other is still waiting.
    batch.mock.calls[0][1].onEnter([targets[0]]);
    to.mockClear();
    options.onEnter();
    expect(to).toHaveBeenCalledTimes(1);
    expect(to.mock.calls[0][0]).toEqual([targets[1]]);

    // Nothing left: a second call does not animate again.
    to.mockClear();
    options.onEnter();
    expect(to).not.toHaveBeenCalled();
  });

  it('sets up a scrubbed parallax for each parallax element, using its root as the trigger', async () => {
    mockMatchMedia(DESKTOP);
    render(<ScrollEffects />);
    await waitFor(() => expect(fromTo).toHaveBeenCalledTimes(2));

    const [first, from, toVars] = fromTo.mock.calls[0];
    expect((first as HTMLElement).dataset.parallax).toBe('6');
    expect(from.yPercent).toBe(-6);
    expect(toVars.yPercent).toBe(6);
    expect(toVars.scrollTrigger.scrub).toBe(true);
    expect(toVars.scrollTrigger.trigger).toBe(document.querySelector('figure'));

    // No explicit root: falls back to the parent element.
    const lone = fromTo.mock.calls[1];
    expect(lone[2].scrollTrigger.trigger).toBe(document.body);
  });

  it('does nothing when the user prefers reduced motion', async () => {
    mockMatchMedia(REDUCED);
    render(<ScrollEffects />);
    await new Promise((r) => setTimeout(r, 20));
    expect(set).not.toHaveBeenCalled();
    expect(batch).not.toHaveBeenCalled();
  });

  it('reverts everything on unmount', async () => {
    mockMatchMedia(DESKTOP);
    const { unmount } = render(<ScrollEffects />);
    await waitFor(() => expect(batch).toHaveBeenCalled());
    unmount();
    expect(contextRevert).toHaveBeenCalledTimes(1);
  });
});
