import { tiltFromPointer } from './tilt';

const box = { left: 100, top: 200, width: 200, height: 100 };

describe('tiltFromPointer', () => {
  it('is flat with the glow centred when the pointer is at the centre', () => {
    const t = tiltFromPointer(box, 200, 250);
    expect(Math.abs(t.rx)).toBe(0);
    expect(Math.abs(t.ry)).toBe(0);
    expect(t.mx).toBe(50);
    expect(t.my).toBe(50);
  });

  it('rotates by the maximum at the edges', () => {
    const right = tiltFromPointer(box, 300, 250, 8);
    expect(right.ry).toBe(8);
    const left = tiltFromPointer(box, 100, 250, 8);
    expect(left.ry).toBe(-8);
    const bottom = tiltFromPointer(box, 200, 300, 8);
    expect(bottom.rx).toBe(-8);
    const top = tiltFromPointer(box, 200, 200, 8);
    expect(top.rx).toBe(8);
  });

  it('clamps a pointer outside the box', () => {
    const t = tiltFromPointer(box, 9999, -9999, 6);
    expect(t.ry).toBe(6);
    expect(t.rx).toBe(6);
    expect(t.mx).toBe(100);
    expect(t.my).toBe(0);
  });

  it('reports normalised offsets for shifting inner content', () => {
    const t = tiltFromPointer(box, 300, 200);
    expect(t.nx).toBe(1);
    expect(t.ny).toBe(-1);
  });

  it('does not divide by zero for an empty box', () => {
    const t = tiltFromPointer({ left: 0, top: 0, width: 0, height: 0 }, 10, 10);
    expect(Number.isFinite(t.rx)).toBe(true);
    expect(Number.isFinite(t.mx)).toBe(true);
    expect(t.mx).toBe(50);
  });
});
