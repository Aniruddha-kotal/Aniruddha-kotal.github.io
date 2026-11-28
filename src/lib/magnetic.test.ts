import { magneticOffset } from './magnetic';

const box = { left: 100, top: 100, width: 100, height: 40 }; // centre (150, 120)

describe('magneticOffset', () => {
  it('does nothing when the pointer is far away', () => {
    expect(magneticOffset(box, 600, 600)).toEqual({ x: 0, y: 0 });
    expect(magneticOffset(box, 100, 100 - 71)).toEqual({ x: 0, y: 0 });
  });

  it('pulls toward the pointer when close', () => {
    const { x, y } = magneticOffset(box, 190, 130);
    expect(x).toBeGreaterThan(0);
    expect(y).toBeGreaterThan(0);
  });

  it('pulls left and up when the pointer is left of and above the centre', () => {
    const { x, y } = magneticOffset(box, 110, 105);
    expect(x).toBeLessThan(0);
    expect(y).toBeLessThan(0);
  });

  it('is zero when the pointer is exactly at the centre', () => {
    const { x, y } = magneticOffset(box, 150, 120);
    expect(Math.abs(x)).toBe(0);
    expect(Math.abs(y)).toBe(0);
  });

  it('never exceeds the max offset', () => {
    const big = { left: 0, top: 0, width: 1000, height: 1000 };
    const { x, y } = magneticOffset(big, 990, 990, { max: 10, strength: 1 });
    expect(x).toBe(10);
    expect(y).toBe(10);
  });

  it('respects radius and strength options', () => {
    expect(magneticOffset(box, 100, 100 - 30, { radius: 20 })).toEqual({ x: 0, y: 0 });
    const weak = magneticOffset(box, 190, 130, { strength: 0.1 });
    const strong = magneticOffset(box, 190, 130, { strength: 0.4 });
    expect(strong.x).toBeGreaterThan(weak.x);
  });
});
