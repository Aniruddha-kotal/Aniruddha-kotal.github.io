import { act } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { TiltCard } from './TiltCard';
import { DESKTOP, REDUCED, TOUCH, mockMatchMedia } from '@/test-utils';

function setup() {
  const utils = render(
    <TiltCard className="card">
      <h3>Card title</h3>
    </TiltCard>,
  );
  const card = utils.container.querySelector('article') as HTMLElement;
  card.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100 }) as DOMRect;
  return { ...utils, card };
}

describe('TiltCard', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders its children and applies the card class', () => {
    mockMatchMedia(DESKTOP);
    const { card } = setup();
    expect(screen.getByRole('heading', { name: 'Card title' })).toBeInTheDocument();
    expect(card).toHaveClass('card');
  });

  it('marks the outer wrapper for scroll reveals, keeping the tilt on the inner card', () => {
    mockMatchMedia(DESKTOP);
    const { container, card } = setup();
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper).toHaveAttribute('data-reveal');
    expect(card).not.toHaveAttribute('data-reveal');
  });

  it('hides the decorative glow from assistive technology', () => {
    mockMatchMedia(DESKTOP);
    const { card } = setup();
    expect(card.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it('tilts toward the pointer and activates on hover', async () => {
    mockMatchMedia(DESKTOP);
    const { card } = setup();

    fireEvent.pointerEnter(card);
    expect(card).toHaveAttribute('data-active', 'true');

    fireEvent(card, new MouseEvent('pointermove', { clientX: 200, clientY: 50, bubbles: true }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(40);
    });

    expect(card.style.getPropertyValue('--ry')).toBe('6.00deg');
    expect(card.style.getPropertyValue('--mx')).toBe('100.0%');
  });

  it('resets when the pointer leaves', async () => {
    mockMatchMedia(DESKTOP);
    const { card } = setup();
    fireEvent.pointerEnter(card);
    fireEvent(card, new MouseEvent('pointermove', { clientX: 150, clientY: 20, bubbles: true }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(40);
    });
    expect(card.style.getPropertyValue('--ry')).not.toBe('');

    fireEvent.pointerLeave(card);
    expect(card).toHaveAttribute('data-active', 'false');
    expect(card.style.getPropertyValue('--ry')).toBe('');
  });

  it.each([
    ['touch devices', TOUCH],
    ['reduced motion', REDUCED],
  ])('stays static on %s', async (_label, query) => {
    mockMatchMedia(query);
    const { card } = setup();
    fireEvent.pointerEnter(card);
    fireEvent(card, new MouseEvent('pointermove', { clientX: 150, clientY: 20, bubbles: true }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(40);
    });
    expect(card).toHaveAttribute('data-active', 'false');
    expect(card.style.getPropertyValue('--ry')).toBe('');
  });
});
