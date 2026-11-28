import { render, waitFor } from '@testing-library/react';
import { act } from 'react';
import { HeroScene } from './HeroScene';
import { READY_EVENT } from '@/lib/ready';

const assemble = vi.fn();
const dispose = vi.fn();
const createParticleScene = vi.fn();

vi.mock('@/lib/three/particleScene', () => ({
  createParticleScene: (...args: unknown[]) => createParticleScene(...args),
}));

describe('HeroScene', () => {
  beforeEach(() => {
    assemble.mockReset();
    dispose.mockReset();
    createParticleScene.mockReset();
    createParticleScene.mockResolvedValue({ assemble, dispose });
    delete document.documentElement.dataset.ready;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders an aria-hidden container so assistive tech ignores the canvas', () => {
    const { container } = render(<HeroScene />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('creates the scene once idle, then assembles it when the page is ready', async () => {
    const { container } = render(<HeroScene />);
    await waitFor(() => expect(createParticleScene).toHaveBeenCalledTimes(1));

    const args = createParticleScene.mock.calls[0][0];
    expect(args.imageUrl).toBe('/img/art-face-mask.webp');
    expect(args.container).toBe(container.firstElementChild);

    await waitFor(() => expect(container.firstElementChild).toHaveAttribute('data-live', 'true'));
    expect(assemble).not.toHaveBeenCalled();

    act(() => {
      window.dispatchEvent(new Event(READY_EVENT));
    });
    expect(assemble).toHaveBeenCalledTimes(1);
  });

  it('disposes the scene on unmount', async () => {
    const { unmount } = render(<HeroScene />);
    await waitFor(() => expect(createParticleScene).toHaveBeenCalled());
    await waitFor(() => expect(dispose).not.toHaveBeenCalled());
    await act(async () => {
      await Promise.resolve();
    });
    unmount();
    expect(dispose).toHaveBeenCalledTimes(1);
  });

  it('stays quiet and keeps the page working when WebGL fails', async () => {
    createParticleScene.mockRejectedValue(new Error('WebGL not supported'));
    const { container } = render(<HeroScene />);
    await waitFor(() => expect(createParticleScene).toHaveBeenCalled());
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.firstElementChild).not.toHaveAttribute('data-live');
    expect(console.warn).toHaveBeenCalled();
  });

  it('disposes a scene that finishes loading after unmount', async () => {
    let resolve!: (v: unknown) => void;
    createParticleScene.mockReturnValue(new Promise((r) => (resolve = r)));
    const { unmount } = render(<HeroScene />);
    await waitFor(() => expect(createParticleScene).toHaveBeenCalled());
    unmount();
    await act(async () => {
      resolve({ assemble, dispose });
      await Promise.resolve();
    });
    expect(dispose).toHaveBeenCalledTimes(1);
  });
});
