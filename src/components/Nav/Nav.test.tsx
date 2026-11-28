import { act } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { content } from '@/content/content';
import { FakeIntersectionObserver, installFakeIntersectionObserver } from '@/test-utils';
import { Nav, NAV_ITEMS } from './Nav';

describe('Nav', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('links back to the top with the name as its accessible label', () => {
    render(<Nav />);
    const home = screen.getByRole('link', { name: `${content.profile.name}, back to top` });
    expect(home).toHaveAttribute('href', '#top');
  });

  it('has a link for every section', () => {
    render(<Nav />);
    for (const item of NAV_ITEMS) {
      expect(screen.getByRole('link', { name: new RegExp(item.label) })).toHaveAttribute(
        'href',
        `#${item.id}`,
      );
    }
  });

  it('hides the name tag while the hero is on screen and shows it after scrolling past', () => {
    installFakeIntersectionObserver();
    const hero = document.createElement('section');
    hero.id = 'hero';
    document.body.appendChild(hero);
    render(<Nav />);
    const home = screen.getByRole('link', { name: /back to top/ });
    const watcher = FakeIntersectionObserver.instances.find((o) => o.observed.includes(hero))!;
    expect(watcher).toBeDefined();

    act(() => watcher.trigger(true));
    expect(home).toHaveAttribute('data-hero', 'true');

    act(() => watcher.trigger(false));
    expect(home).toHaveAttribute('data-hero', 'false');
  });

  it('scrolls to the target section on click', () => {
    const target = document.createElement('section');
    target.id = 'about';
    document.body.appendChild(target);
    render(<Nav />);
    fireEvent.click(screen.getByRole('link', { name: /About/ }));
    expect(target.scrollIntoView).toHaveBeenCalled();
  });

  it('toggles the mobile menu and closes it with Escape', () => {
    render(<Nav />);
    const toggle = screen.getByRole('button', { name: 'Menu' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Close' })).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  });
});
