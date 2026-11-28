import { render } from '@testing-library/react';
import { content, type SocialIconName } from '@/content/content';
import { SocialIcon } from './SocialIcon';

const NAMES: SocialIconName[] = [
  'linkedin',
  'github',
  'instagram',
  'leetcode',
  'codingninjas',
  'topmate',
];

describe('SocialIcon', () => {
  it.each(NAMES)('renders %s as a decorative single-colour SVG', (name) => {
    const { container } = render(<SocialIcon name={name} size={20} />);
    const svg = container.querySelector('svg')!;
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
    expect(svg).toHaveAttribute('fill', 'currentColor');
    expect(svg).toHaveAttribute('width', '20');
    expect(svg.querySelector('path')?.getAttribute('d')?.length).toBeGreaterThan(40);
  });

  it('uses a different shape for every icon', () => {
    const paths = NAMES.map((name) => {
      const { container, unmount } = render(<SocialIcon name={name} />);
      const d = container.querySelector('path')!.getAttribute('d');
      unmount();
      return d;
    });
    expect(new Set(paths).size).toBe(NAMES.length);
  });

  it('draws the Topmate pac-man as a hole in the disc (even-odd fill)', () => {
    const { container } = render(<SocialIcon name="topmate" />);
    const path = container.querySelector('path')!;
    expect(path).toHaveAttribute('fill-rule', 'evenodd');
    expect(container.querySelector('svg')).toHaveAttribute('viewBox', '20 20 160 160');
  });

  it('only sets an even-odd fill where it is needed', () => {
    const { container } = render(<SocialIcon name="github" />);
    expect(container.querySelector('path')).not.toHaveAttribute('fill-rule');
  });

  it('has an icon for every link in the content', () => {
    for (const link of content.links) {
      const { container, unmount } = render(<SocialIcon name={link.icon} />);
      expect(container.querySelector('svg'), link.label).not.toBeNull();
      unmount();
    }
  });

  it('passes a class name through', () => {
    const { container } = render(<SocialIcon name="topmate" className="brand" />);
    expect(container.querySelector('svg')).toHaveClass('brand');
  });
});
