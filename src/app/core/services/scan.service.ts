import { inject, Injectable } from '@angular/core';

import { StorageService } from './storage.service';

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

/** Chroma-normalized feature: brightness-independent hue plus luminance. */
export interface ColorFeature {
  /** r / (r+g+b) */
  cr: number;
  /** g / (r+g+b) */
  cg: number;
  /** Average channel value 0..255. */
  luma: number;
  /** max-min channel spread — low for white/gray. */
  spread: number;
}

export interface Classification {
  /** Color index (URFDLB home-face convention) per sample. */
  labels: number[];
  /** Assignment confidence per sample (distance margin, higher = surer). */
  confidences: number[];
}

export function toFeature({ r, g, b }: Rgb): ColorFeature {
  const sum = Math.max(1, r + g + b);
  return {
    cr: r / sum,
    cg: g / sum,
    luma: (r + g + b) / 3,
    spread: Math.max(r, g, b) - Math.min(r, g, b),
  };
}

function distance(a: ColorFeature, b: ColorFeature): number {
  // Chroma dominates; luma/spread break white-vs-yellow style ties.
  const dc = (a.cr - b.cr) ** 2 + (a.cg - b.cg) ** 2;
  const dl = ((a.luma - b.luma) / 255) ** 2;
  const ds = ((a.spread - b.spread) / 255) ** 2;
  return dc * 8 + dl * 0.4 + ds * 1.2;
}

/**
 * Constrained nearest-centroid classification of all 54 sticker samples.
 * Centroids are seeded from the six *center* stickers (ground truth for
 * each color under the current lighting), then samples are assigned
 * greedily by confidence margin under an exactly-9-per-color quota.
 */
export function classifyStickers(samples: Rgb[], centerIndices: number[]): Classification {
  const features = samples.map(toFeature);
  const centroids = centerIndices.map((i) => features[i]);
  // Center i belongs to face i (scan order fills faces in URFDLB layout).
  const quota = new Array<number>(6).fill(9);
  const labels = new Array<number>(samples.length).fill(-1);
  const confidences = new Array<number>(samples.length).fill(0);

  // Centers are fixed by definition.
  centerIndices.forEach((sampleIdx, face) => {
    labels[sampleIdx] = face;
    quota[face]--;
    confidences[sampleIdx] = Number.POSITIVE_INFINITY;
  });

  interface Candidate {
    sample: number;
    distances: { face: number; d: number }[];
  }
  const pending: Candidate[] = features
    .map((f, sample) => ({
      sample,
      distances: centroids
        .map((c, face) => ({ face, d: distance(f, c) }))
        .sort((x, y) => x.d - y.d),
    }))
    .filter((c) => labels[c.sample] === -1);

  while (pending.length > 0) {
    // Pick the sample with the largest margin between its best two
    // *available* colors — the most confident assignment first.
    let bestIdx = 0;
    let bestMargin = -1;
    let bestFace = -1;
    let bestD = 0;
    for (let i = 0; i < pending.length; i++) {
      const available = pending[i].distances.filter((x) => quota[x.face] > 0);
      const first = available[0];
      const second = available[1];
      const margin = second ? second.d - first.d : Number.POSITIVE_INFINITY;
      if (margin > bestMargin) {
        bestMargin = margin;
        bestIdx = i;
        bestFace = first.face;
        bestD = first.d;
      }
    }
    const chosen = pending.splice(bestIdx, 1)[0];
    labels[chosen.sample] = bestFace;
    confidences[chosen.sample] = bestMargin === Number.POSITIVE_INFINITY ? 1 : bestMargin;
    void bestD;
    quota[bestFace]--;
  }

  return { labels, confidences };
}

/** Median RGB of a square patch from image data (robust to glare pixels). */
export function medianPatch(
  data: Uint8ClampedArray,
  imageWidth: number,
  x: number,
  y: number,
  size: number,
): Rgb {
  const rs: number[] = [];
  const gs: number[] = [];
  const bs: number[] = [];
  for (let dy = 0; dy < size; dy++) {
    for (let dx = 0; dx < size; dx++) {
      const i = ((y + dy) * imageWidth + (x + dx)) * 4;
      rs.push(data[i]);
      gs.push(data[i + 1]);
      bs.push(data[i + 2]);
    }
  }
  const mid = (arr: number[]) => arr.sort((a, b) => a - b)[Math.floor(arr.length / 2)];
  return { r: mid(rs), g: mid(gs), b: mid(bs) };
}

export interface Calibration {
  /** Feature centroid per color index. */
  centroids: ColorFeature[];
}

@Injectable({ providedIn: 'root' })
export class ScanService {
  private readonly storage = inject(StorageService);

  saveCalibration(samples: Rgb[], labels: number[]): void {
    const sums: { cr: number; cg: number; luma: number; spread: number; n: number }[] =
      Array.from({ length: 6 }, () => ({ cr: 0, cg: 0, luma: 0, spread: 0, n: 0 }));
    samples.forEach((s, i) => {
      const f = toFeature(s);
      const bucket = sums[labels[i]];
      bucket.cr += f.cr;
      bucket.cg += f.cg;
      bucket.luma += f.luma;
      bucket.spread += f.spread;
      bucket.n++;
    });
    const centroids = sums.map((b) => ({
      cr: b.cr / Math.max(1, b.n),
      cg: b.cg / Math.max(1, b.n),
      luma: b.luma / Math.max(1, b.n),
      spread: b.spread / Math.max(1, b.n),
    }));
    this.storage.write<Calibration>('calibration', { centroids });
  }

  loadCalibration(): Calibration | null {
    return this.storage.read<Calibration | null>('calibration', null);
  }

  /** Classify 9 patches against saved calibration (guidance-time check). */
  classifyWithCalibration(samples: Rgb[], calibration: Calibration): number[] {
    return samples.map((s) => {
      const f = toFeature(s);
      let best = 0;
      let bestD = Number.POSITIVE_INFINITY;
      calibration.centroids.forEach((c, face) => {
        const d = distance(f, c);
        if (d < bestD) {
          bestD = d;
          best = face;
        }
      });
      return best;
    });
  }
}
