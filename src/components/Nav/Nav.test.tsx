import { fireEvent, render, screen } from '@testing-library/react';
import { Nav, NAV_ITEMS } from './Nav';

describe('Nav', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('has no logo or name, only section links', () => {
    render(<Nav />);
    expect(screen.queryByText(/aniruddha|kotal/i)).toBeNull();
    for (const item of NAV_ITEMS) {
      expect(screen.getByRole('link', { name: new RegExp(item.label) })).toHaveAttribute(
        'href',
        `#${item.id}`,
      );
    }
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
