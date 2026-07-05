import { describe, expect, it } from 'vitest';

import { classifyStickers, Rgb, toFeature } from './scan.service';

/** Nominal sticker colors (approximate sRGB of a real cube). */
const NOMINAL: Rgb[] = [
  { r: 235, g: 235, b: 235 }, // white (U)
  { r: 200, g: 30, b: 30 }, // red (R)
  { r: 20, g: 150, b: 70 }, // green (F)
  { r: 235, g: 210, b: 20 }, // yellow (D)
  { r: 240, g: 130, b: 20 }, // orange (L)
  { r: 20, g: 70, b: 180 }, // blue (B)
];

/** Simulate lighting: scale brightness and add a color temperature tint. */
function lit(c: Rgb, brightness: number, warmth: number, noise: number, seed: number): Rgb {
  let s = seed;
  const rnd = () => {
    s = (s * 48271) % 2147483647;
    return (s / 2147483647 - 0.5) * 2;
  };
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return {
    r: clamp(c.r * brightness * (1 + warmth * 0.15) + rnd() * noise),
    g: clamp(c.g * brightness + rnd() * noise),
    b: clamp(c.b * brightness * (1 - warmth * 0.15) + rnd() * noise),
  };
}

/**
 * Build a full 54-sample scan: 9 stickers per color, shuffled, with the
 * centers (sample index = face*9+4) holding their own color.
 */
function buildScan(brightness: number, warmth: number, noise: number, seed: number) {
  const samples: Rgb[] = [];
  const truth: number[] = [];
  // A fixed plausible-looking permutation of colors across positions:
  // each face gets a mix but centers stay their own color.
  let k = seed;
  const colorPool: number[] = [];
  for (let color = 0; color < 6; color++) {
    for (let i = 0; i < 8; i++) {
      colorPool.push(color);
    }
  }
  // Deterministic shuffle.
  for (let i = colorPool.length - 1; i > 0; i--) {
    k = (k * 48271) % 2147483647;
    const j = k % (i + 1);
    [colorPool[i], colorPool[j]] = [colorPool[j], colorPool[i]];
  }
  let poolIdx = 0;
  for (let face = 0; face < 6; face++) {
    for (let pos = 0; pos < 9; pos++) {
      const color = pos === 4 ? face : colorPool[poolIdx++];
      truth.push(color);
      samples.push(lit(NOMINAL[color], brightness, warmth, noise, seed + face * 97 + pos));
    }
  }
  return { samples, truth };
}

const CENTER_INDICES = [4, 13, 22, 31, 40, 49];

describe('sticker classification', () => {
  // maxWrong 0 for realistic conditions; the near-dark extreme may flag a
  // few stickers, which the scan UI hands to one-tap manual correction.
  const conditions = [
    { name: 'neutral', brightness: 1.0, warmth: 0, noise: 6, maxWrong: 0 },
    { name: 'dim', brightness: 0.45, warmth: 0, noise: 10, maxWrong: 0 },
    { name: 'warm indoor', brightness: 0.8, warmth: 0.6, noise: 8, maxWrong: 0 },
    { name: 'cool daylight', brightness: 1.1, warmth: -0.5, noise: 8, maxWrong: 0 },
    { name: 'very dim & warm', brightness: 0.35, warmth: 0.5, noise: 12, maxWrong: 4 },
  ];

  for (const cond of conditions) {
    it(`classifies stickers under ${cond.name} lighting`, () => {
      for (let seed = 1; seed <= 10; seed++) {
        const { samples, truth } = buildScan(cond.brightness, cond.warmth, cond.noise, seed);
        const { labels } = classifyStickers(samples, CENTER_INDICES);
        const wrong = labels.filter((l, i) => l !== truth[i]).length;
        expect(wrong, `${cond.name} seed ${seed}`).toBeLessThanOrEqual(cond.maxWrong);
      }
    });
  }

  it('always assigns exactly 9 stickers per color', () => {
    const { samples } = buildScan(0.6, 0.3, 20, 42);
    const { labels } = classifyStickers(samples, CENTER_INDICES);
    const counts = new Array<number>(6).fill(0);
    for (const l of labels) {
      counts[l]++;
    }
    expect(counts).toEqual([9, 9, 9, 9, 9, 9]);
  });

  it('feature space separates white from yellow regardless of brightness', () => {
    const whiteDim = toFeature(lit(NOMINAL[0], 0.4, 0.4, 0, 1));
    const yellowBright = toFeature(lit(NOMINAL[3], 1.1, 0.4, 0, 2));
    // Yellow has a large channel spread; white stays balanced.
    expect(whiteDim.spread).toBeLessThan(60);
    expect(yellowBright.spread).toBeGreaterThan(120);
  });
});
