import { luma, samplePoints, seededRandom, type PixelData } from './sample';

function image(width: number, height: number, pixels: Array<[number, number, number]>): PixelData {
  const data = new Uint8ClampedArray(width * height * 4);
  pixels.forEach(([r, g, b], i) => {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  });
  return { data, width, height };
}

const noJitter = () => 0.5;
const opts = { stride: 1, threshold: 0.2, worldHeight: 2, depth: 0.5, random: noJitter };

describe('luma', () => {
  it('is 0 for black and 1 for white', () => {
    expect(luma(0, 0, 0)).toBe(0);
    expect(luma(255, 255, 255)).toBeCloseTo(1, 5);
  });

  it('weights green most', () => {
    expect(luma(0, 255, 0)).toBeGreaterThan(luma(255, 0, 0));
    expect(luma(255, 0, 0)).toBeGreaterThan(luma(0, 0, 255));
  });
});

describe('samplePoints', () => {
  it('keeps only pixels above the threshold', () => {
    const img = image(2, 2, [
      [0, 0, 0],
      [255, 255, 255],
      [10, 10, 10],
      [200, 200, 200],
    ]);
    const result = samplePoints(img, opts);
    expect(result.count).toBe(2);
    expect(result.positions).toHaveLength(6);
    expect(result.brightness).toHaveLength(2);
  });

  it('pushes brighter pixels closer to the camera', () => {
    const img = image(2, 1, [
      [100, 100, 100],
      [255, 255, 255],
    ]);
    const { positions, brightness } = samplePoints(img, opts);
    expect(brightness[1]).toBeGreaterThan(brightness[0]);
    expect(positions[5]).toBeGreaterThan(positions[2]);
  });

  it('maps the image onto a plane centred on the origin with the right aspect', () => {
    const img = image(4, 2, Array(8).fill([255, 255, 255]) as Array<[number, number, number]>);
    const { positions } = samplePoints(img, { ...opts, worldHeight: 2 });
    const xs = [];
    const ys = [];
    for (let i = 0; i < positions.length; i += 3) {
      xs.push(positions[i]);
      ys.push(positions[i + 1]);
    }
    expect(Math.max(...xs)).toBeLessThanOrEqual(2);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(-2);
    expect(Math.max(...ys)).toBeLessThanOrEqual(1);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(-1);
  });

  it('produces fewer points with a larger stride', () => {
    const img = image(8, 8, Array(64).fill([255, 255, 255]) as Array<[number, number, number]>);
    const dense = samplePoints(img, { ...opts, stride: 1 });
    const sparse = samplePoints(img, { ...opts, stride: 4 });
    expect(dense.count).toBe(64);
    expect(sparse.count).toBe(4);
  });

  it('is deterministic with a seeded random source', () => {
    const img = image(4, 4, Array(16).fill([200, 200, 200]) as Array<[number, number, number]>);
    const a = samplePoints(img, { ...opts, random: seededRandom(42) });
    const b = samplePoints(img, { ...opts, random: seededRandom(42) });
    expect(Array.from(a.positions)).toEqual(Array.from(b.positions));
  });

  it('averages each cell so a thin bright line is not skipped', () => {
    // 2x2 cell with one white pixel: average brightness 0.25, above a 0.2 threshold.
    const img = image(2, 2, [
      [255, 255, 255],
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ]);
    expect(samplePoints(img, { ...opts, stride: 2, threshold: 0.2 }).count).toBe(1);
    expect(samplePoints(img, { ...opts, stride: 2, threshold: 0.3 }).count).toBe(0);
  });

  it('lifts mid-tones with a gamma below 1', () => {
    const img = image(1, 1, [[140, 140, 140]]);
    const flat = samplePoints(img, { ...opts, threshold: 0.1 }).brightness[0];
    const lifted = samplePoints(img, { ...opts, threshold: 0.1, gamma: 0.5 }).brightness[0];
    expect(lifted).toBeGreaterThan(flat);
    expect(lifted).toBeLessThanOrEqual(1);
  });

  it('never exceeds maxCount', () => {
    const img = image(8, 8, Array(64).fill([255, 255, 255]) as Array<[number, number, number]>);
    const result = samplePoints(img, { ...opts, maxCount: 10, random: seededRandom(3) });
    expect(result.count).toBe(10);
    expect(result.positions).toHaveLength(30);
    expect(result.brightness).toHaveLength(10);
  });

  it('rejects invalid input', () => {
    const img = image(1, 1, [[255, 255, 255]]);
    expect(() => samplePoints(img, { ...opts, stride: 0 })).toThrow(RangeError);
    expect(() => samplePoints({ data: [], width: 0, height: 0 }, opts)).toThrow(RangeError);
  });
});

describe('seededRandom', () => {
  it('stays within [0, 1) and repeats for the same seed', () => {
    const r1 = seededRandom(7);
    const r2 = seededRandom(7);
    for (let i = 0; i < 100; i++) {
      const v = r1();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      expect(v).toBe(r2());
    }
  });
});
