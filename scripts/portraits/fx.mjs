// Image effects used to turn photos into portfolio artwork. Pure pixel maths on RGBA buffers,
// with sharp only used for reading, writing and gaussian blur. Everything is deterministic
// (seeded), so re-running produces the same images.

import sharp from 'sharp';

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth 2D value noise in [0, 1]. `scale` is the feature size in pixels. */
export function makeNoise(seed, scale = 28) {
  const rand = seeded(seed);
  const size = 256;
  const table = new Float32Array(size * size).map(() => rand());
  const at = (ix, iy) => table[((iy & 255) << 8) | (ix & 255)];
  const octave = (x, y) => {
    const fx = Math.floor(x);
    const fy = Math.floor(y);
    const tx = x - fx;
    const ty = y - fy;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    return mix(
      mix(at(fx, fy), at(fx + 1, fy), sx),
      mix(at(fx, fy + 1), at(fx + 1, fy + 1), sx),
      sy,
    );
  };
  return (x, y) =>
    octave(x / scale, y / scale) * 0.55 +
    octave((x / scale) * 2.3, (y / scale) * 2.3) * 0.3 +
    octave((x / scale) * 5.1, (y / scale) * 5.1) * 0.15;
}

export function hex(color) {
  const n = parseInt(color.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Piecewise-linear colour ramp. stops: [[position 0..1, '#rrggbb'], ...] -> t => [r, g, b] (0..255) */
export function ramp(stops) {
  const parsed = stops.map(([p, c]) => [p, hex(c)]);
  return (t) => {
    if (t <= parsed[0][0]) return parsed[0][1];
    for (let i = 1; i < parsed.length; i++) {
      const [p1, c1] = parsed[i];
      const [p0, c0] = parsed[i - 1];
      if (t <= p1) {
        const k = (t - p0) / (p1 - p0);
        return [mix(c0[0], c1[0], k), mix(c0[1], c1[1], k), mix(c0[2], c1[2], k)];
      }
    }
    return parsed[parsed.length - 1][1];
  };
}

export const luma = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

/** { data: Uint8ClampedArray (RGBA), width, height } */
export async function load(input, { height, width } = {}) {
  let img = sharp(input).ensureAlpha();
  if (height || width) {
    // Both given means "exactly this size" (used to line a mask up with its photo).
    img = img.resize({
      height,
      width,
      fit: height && width ? 'fill' : 'inside',
      withoutEnlargement: false,
    });
  }
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8ClampedArray(data), width: info.width, height: info.height };
}

export async function save(img, file) {
  await sharp(Buffer.from(img.data.buffer, img.data.byteOffset, img.data.byteLength), {
    raw: { width: img.width, height: img.height, channels: 4 },
  })
    .png({ compressionLevel: 9 })
    .toFile(file);
}

export const clone = (img) => ({
  width: img.width,
  height: img.height,
  data: new Uint8ClampedArray(img.data),
});

/**
 * Gaussian-blurred copy of one channel as 0..1 floats. `pad` replicates the border outward before
 * blurring, so a subject that runs off the frame is not mistaken for having an edge there.
 * sharp returns 3 interleaved channels for a blurred 1-channel buffer, so the real channel count
 * is read from the result instead of assumed.
 */
export async function blurChannel(img, channelIndex, sigma, { pad = 0 } = {}) {
  const { width: w, height: h } = img;
  const pw = w + pad * 2;
  const ph = h + pad * 2;
  const single = Buffer.alloc(pw * ph);
  for (let y = 0; y < ph; y++) {
    const sy = Math.min(h - 1, Math.max(0, y - pad)); // replicate the border outward
    for (let x = 0; x < pw; x++) {
      const sx = Math.min(w - 1, Math.max(0, x - pad));
      single[y * pw + x] = img.data[(sy * w + sx) * 4 + channelIndex];
    }
  }

  const { data, info } = await sharp(single, { raw: { width: pw, height: ph, channels: 1 } })
    .blur(sigma)
    .toColourspace('b-w')
    .raw()
    .toBuffer({ resolveWithObject: true });

  const f = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++)
      f[y * w + x] = data[((y + pad) * pw + x + pad) * info.channels] / 255;
  }
  return f;
}

export function alphaBBox(img, threshold = 24) {
  let x0 = img.width;
  let y0 = img.height;
  let x1 = 0;
  let y1 = 0;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (img.data[(y * img.width + x) * 4 + 3] > threshold) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/**
 * Colour grade: partially desaturate, then blend with a gradient map (navy shadows, purple mids,
 * cyan-white highlights) so the photo shares the site's palette without losing the person.
 */
export function grade(
  img,
  { saturation = 0.55, strength = 0.45, contrast = 1.1, map, lift = 0.0 },
) {
  const out = clone(img);
  const d = out.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const l = luma(r, g, b);
    const gm = map(clamp(l));
    const lr = l * 255;
    const channels = [r, g, b];
    for (let c = 0; c < 3; c++) {
      const desat = mix(lr, channels[c], saturation);
      let v = mix(desat, gm[c], strength);
      v = (v / 255 - 0.5) * contrast + 0.5 + lift;
      d[i + c] = clamp(v) * 255;
    }
  }
  return out;
}

/**
 * Directional rim light on the subject's edge. `light` is the direction the light comes from
 * (x right, y down). Edges that face the light glow most; others keep a faint ambient edge.
 */
export async function rimLight(img, { color, light, sigma = 9, strength = 1, ambient = 0.2 }) {
  const { width: w, height: h } = img;
  const blurred = await blurChannel(img, 3, sigma, { pad: Math.ceil(sigma * 3) });
  const len = Math.hypot(light[0], light[1]) || 1;
  const lx = light[0] / len;
  const ly = light[1] / len;
  const out = clone(img);
  const d = out.data;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      const a = d[p * 4 + 3] / 255;
      if (a === 0) continue;
      const inner = clamp(a - blurred[p]);
      if (inner <= 0.01) continue;
      const gx = blurred[p + 1] - blurred[p - 1];
      const gy = blurred[p + w] - blurred[p - w];
      const gl = Math.hypot(gx, gy) || 1;
      // Outward normal points down the alpha gradient.
      const facing = clamp((-gx / gl) * lx + (-gy / gl) * ly);
      const rim = clamp(inner * 2.2 * (ambient + (1 - ambient) * facing) * strength);
      for (let c = 0; c < 3; c++) {
        const base = d[p * 4 + c] / 255;
        const add = (color[c] / 255) * rim;
        d[p * 4 + c] = (1 - (1 - base) * (1 - add)) * 255; // screen blend
      }
    }
  }
  return out;
}

/** Fades the alpha to zero toward the bottom edge so the subject emerges from the dark. */
export function fadeBottom(img, fraction = 0.2, from = 1) {
  const out = clone(img);
  const { width: w, height: h } = out;
  for (let y = 0; y < h; y++) {
    const k = smoothstep(from, from - fraction, y / h);
    if (k >= 1) continue;
    for (let x = 0; x < w; x++) out.data[(y * w + x) * 4 + 3] *= k;
  }
  return out;
}

/** Adds transparent canvas around the image so particles have room to drift past the subject. */
export function extend(img, { left = 0, right = 0, top = 0, bottom = 0 }) {
  const width = img.width + left + right;
  const height = img.height + top + bottom;
  const out = { width, height, data: new Uint8ClampedArray(width * height * 4) };
  for (let y = 0; y < img.height; y++) {
    const from = y * img.width * 4;
    const to = ((y + top) * width + left) * 4;
    out.data.set(img.data.subarray(from, from + img.width * 4), to);
  }
  return out;
}

/**
 * Makes one side of the subject break apart into drifting particles. The body erodes through a
 * fine noise field with a glowing break-up edge, and a share of the removed pixels is re-emitted
 * as glowing dots that drift away from the subject.
 */
export function dissolve(
  img,
  {
    seed = 7,
    start = 0.5,
    end = 1.05,
    spawn = 0.12,
    drift = 0.35,
    rise = 0.15,
    glow = [0, 240, 255],
    side = 'right',
    noiseScale = 15,
    edgeGlow = 0.85,
    size = [0.7, 2.6],
    bbox: given,
  },
) {
  const { width: w, height: h } = img;
  const out = clone(img);
  const d = out.data;
  const rand = seeded(seed);
  const noise = makeNoise(seed + 1, noiseScale);
  const warpNoise = makeNoise(seed + 2, Math.max(60, noiseScale * 8));
  const bb = given ?? alphaBBox(img);
  const dir = side === 'right' ? 1 : -1;

  const layer = new Float32Array(w * h * 4); // premultiplied particle layer
  const dot = (cx, cy, radius, r, g, b, a) => {
    const x0 = Math.max(0, Math.floor(cx - radius - 1));
    const x1 = Math.min(w - 1, Math.ceil(cx + radius + 1));
    const y0 = Math.max(0, Math.floor(cy - radius - 1));
    const y1 = Math.min(h - 1, Math.ceil(cy + radius + 1));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dist = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        const f = clamp(1 - dist / (radius + 0.8)) * a;
        if (f <= 0) continue;
        const o = (y * w + x) * 4;
        layer[o] += r * f;
        layer[o + 1] += g * f;
        layer[o + 2] += b * f;
        layer[o + 3] += f;
      }
    }
  };

  for (let y = bb.y0; y <= bb.y1; y++) {
    for (let x = bb.x0; x <= bb.x1; x++) {
      const p = (y * w + x) * 4;
      const a = d[p + 3];
      if (a === 0) continue;
      const baseAlong = side === 'right' ? (x - bb.x0) / bb.w : (bb.x1 - x) / bb.w;
      // Warp the boundary with low-frequency noise and a slight diagonal so it is not a straight line.
      const warp = (warpNoise(x, y) - 0.5) * 0.34 + ((y - bb.y0) / bb.h - 0.5) * 0.14;
      const along = baseAlong + warp;
      const t = smoothstep(start, end, along);
      if (t <= 0) continue;

      // Erosion threshold rises toward the dissolving side; the soft band around it is the edge.
      const n = noise(x, y);
      const th = Math.pow(t, 1.1) * 1.08;
      const keep = smoothstep(th - 0.07, th + 0.07, n);

      if (keep < 1) {
        // Partly eroded pixels glow along the break-up edge.
        const edge = (1 - keep) * keep * 4; // peaks where keep is about 0.5
        const e = clamp(edge * edgeGlow);
        for (let c = 0; c < 3; c++) d[p + c] = mix(d[p + c], glow[c], e);

        if (rand() < spawn * (1 - keep * 0.7)) {
          const k = 0.45 + 0.55 * t;
          const px = x + dir * drift * bb.w * Math.pow(t, 0.75) * (0.04 + rand() * 0.96);
          const py = y - rise * bb.h * t * rand() + (rand() - 0.5) * 0.09 * bb.h * t;
          const cyan = clamp(0.5 + 0.5 * t);
          const r = mix(d[p], glow[0], cyan);
          const g = mix(d[p + 1], glow[1], cyan);
          const b = mix(d[p + 2], glow[2], cyan);
          const bright = 1 + rand() * 0.6;
          const radius = size[0] + Math.pow(rand(), 2.2) * (size[1] - size[0]);
          dot(px, py, radius, r * bright, g * bright, b * bright, (1 - 0.4 * t) * k);
        }
      }
      d[p + 3] = a * keep;
    }
  }

  // Composite the particle layer over the eroded body (premultiplied).
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    const pa = clamp(layer[o + 3]);
    if (pa <= 0.001) continue;
    const ba = d[o + 3] / 255;
    const outA = pa + ba * (1 - pa);
    for (let c = 0; c < 3; c++) {
      const pc = clamp(layer[o + c] / 255 / Math.max(layer[o + 3], 0.001));
      const bc = d[o + c] / 255;
      d[o + c] = ((pc * pa + bc * ba * (1 - pa)) / Math.max(outA, 0.001)) * 255;
    }
    d[o + 3] = outA * 255;
  }
  return out;
}
