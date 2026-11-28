import { render, screen } from '@testing-library/react';
import Home from './page';

describe('Home page', () => {
  it('renders the main heading', () => {
    render(<Home />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/software developer/i);
  });

  it('shows the three palette swatches', () => {
    render(<Home />);
    const palette = screen.getByLabelText(/colour palette/i);
    expect(palette.children).toHaveLength(3);
  });
});
