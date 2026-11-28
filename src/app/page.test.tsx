import { render, screen } from '@testing-library/react';
import Home from './page';
import { content } from '@/content/content';
import { allImageNames } from '@/content/images';

describe('Home page (Task 2 preview)', () => {
  it('renders the main heading', () => {
    render(<Home />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/software developer/i);
  });

  it('lists every role, project and skill group from the content', () => {
    render(<Home />);
    for (const role of content.experience) {
      expect(screen.getByText(new RegExp(role.company))).toBeInTheDocument();
    }
    for (const project of content.projects) {
      expect(screen.getByText(project.name)).toBeInTheDocument();
    }
    for (const group of content.skills) {
      expect(screen.getByText(`${group.group}:`)).toBeInTheDocument();
    }
  });

  it('renders all optimised images with dimensions to avoid layout shift', () => {
    const { container } = render(<Home />);
    const imgs = container.querySelectorAll('img');
    expect(imgs).toHaveLength(allImageNames().length);
    for (const img of imgs) {
      expect(img).toHaveAttribute('width');
      expect(img).toHaveAttribute('height');
      expect(img).toHaveAttribute('alt');
    }
  });
});
