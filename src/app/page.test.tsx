import { render, screen, within } from '@testing-library/react';
import Home from './page';
import { content } from '@/content/content';
import { NAV_ITEMS } from '@/components/Nav/Nav';

// jsdom has no WebGL, so the 3D scene is replaced with a stub that never resolves.
vi.mock('@/lib/three/particleScene', () => ({
  createParticleScene: () => new Promise(() => {}),
}));

describe('Home page', () => {
  it('renders a single h1 with the role', () => {
    render(<Home />);
    const h1s = screen.getAllByRole('heading', { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent(/software developer/i);
  });

  it('renders every nav target section with a labelled heading', () => {
    const { container } = render(<Home />);
    for (const item of NAV_ITEMS) {
      const section = container.querySelector(`#${item.id}`);
      expect(section, `section #${item.id}`).not.toBeNull();
      expect(within(section as HTMLElement).getByRole('heading', { level: 2 })).toBeInTheDocument();
    }
  });

  it('shows every role, project and skill group from the content', () => {
    render(<Home />);
    for (const role of content.experience) {
      expect(screen.getAllByText(new RegExp(role.company)).length).toBeGreaterThan(0);
    }
    for (const project of content.projects) {
      expect(screen.getByRole('heading', { name: project.name })).toBeInTheDocument();
    }
    for (const group of content.skills) {
      expect(screen.getByRole('heading', { name: group.group })).toBeInTheDocument();
    }
  });

  it('gives every image dimensions, and either alt text or a hidden decorative wrapper', () => {
    const { container } = render(<Home />);
    const imgs = Array.from(container.querySelectorAll('img'));
    const informative = imgs.filter((img) => img.getAttribute('alt'));
    const decorative = imgs.filter((img) => img.getAttribute('alt') === '');

    expect(informative).toHaveLength(1 + content.gallery.length);
    expect(decorative.length).toBeGreaterThan(0);
    for (const img of imgs) {
      expect(img).toHaveAttribute('width');
      expect(img).toHaveAttribute('height');
    }
    for (const img of informative) expect(img.getAttribute('alt')!.length).toBeGreaterThan(5);
    for (const img of decorative) expect(img.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('greets the visitor above the name', () => {
    const { container } = render(<Home />);
    const hero = container.querySelector('#hero') as HTMLElement;
    const greeting = within(hero).getByText(content.profile.greeting, { exact: false });
    const h1 = screen.getByRole('heading', { level: 1 });
    // The greeting comes first in the document, so it is the first thing read and seen.
    expect(greeting.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The waving hand is decorative.
    const hand = hero.querySelector('svg[aria-hidden="true"]');
    expect(hand).not.toBeNull();
  });

  it('offers the resume as a download in the hero and contact sections', () => {
    const { container } = render(<Home />);
    for (const id of ['hero', 'contact']) {
      const section = container.querySelector(`#${id}`) as HTMLElement;
      const link = within(section).getByRole('link', { name: /download resume/i });
      expect(link).toHaveAttribute('href', content.profile.resumePath);
      expect(link).toHaveAttribute('download');
    }
  });

  it('keeps icons decorative so link names stay clean', () => {
    const { container } = render(<Home />);
    const icons = container.querySelectorAll('a svg, button svg');
    expect(icons.length).toBeGreaterThanOrEqual(8);
    for (const icon of icons) expect(icon).toHaveAttribute('aria-hidden', 'true');
    // The icon must not leak into the accessible name.
    expect(screen.getAllByRole('link', { name: 'LinkedIn' }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'Get in touch' }).length).toBeGreaterThan(0);
  });

  it('shows a brand icon with every social link, without changing the link names', () => {
    const { container } = render(<Home />);
    const contact = container.querySelector('#contact') as HTMLElement;
    for (const link of content.links) {
      const anchor = within(contact).getByRole('link', { name: link.label });
      expect(anchor).toHaveAttribute('href', link.href);
      const icons = anchor.querySelectorAll('svg');
      // The brand mark and the small arrow, both decorative.
      expect(icons.length).toBeGreaterThanOrEqual(2);
      for (const icon of icons) expect(icon).toHaveAttribute('aria-hidden', 'true');
    }
    expect(within(contact).getByRole('link', { name: 'Instagram' })).toBeInTheDocument();
  });

  it('opens external links safely', () => {
    const { container } = render(<Home />);
    for (const a of container.querySelectorAll('a[target="_blank"]')) {
      expect(a.getAttribute('rel')).toContain('noopener');
    }
  });

  it('puts the name at the top of the hero, in the h1 together with the role', () => {
    const { container } = render(<Home />);
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent(content.profile.name);
    expect(h1).toHaveTextContent(content.profile.role);
    // The name comes before the role, so it is what a visitor reads first.
    const text = h1.textContent ?? '';
    expect(text.indexOf(content.profile.name)).toBeLessThan(text.indexOf(content.profile.role));
    expect(container.querySelector('#hero')).toContainElement(h1);
  });

  it('still signs the page off with the name in the contact footer', () => {
    const { container } = render(<Home />);
    const contact = container.querySelector('#contact') as HTMLElement;
    expect(contact.textContent).toContain(content.profile.name);
  });
});
