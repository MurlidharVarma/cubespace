import { Injectable } from '@angular/core';

export interface Region {
  x: number;
  y: number;
  width: number;
  height: number;
  /** 0..1 — fraction of scored pixels inside the box. */
  confidence: number;
}

const GRID_W = 96;
const GRID_H = 72;
const EMA_ALPHA = 0.3;

/**
 * Coarse cube localization: score pixels by color saturation (sticker
 * colors are highly saturated; white stickers ride along inside the hull),
 * take the largest connected mass's bounding box, smooth with an EMA.
 * This is a *region*, not a pose — it anchors the privacy mask and the
 * arrow overlay, and degrades gracefully to the fixed reticle.
 */
@Injectable({ providedIn: 'root' })
export class DetectionService {
  private canvas?: OffscreenCanvas | HTMLCanvasElement;
  private ctx?: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null;
  private smoothed?: Region;

  detect(video: HTMLVideoElement): Region | undefined {
    if (!video.videoWidth) {
      return this.smoothed;
    }
    if (!this.canvas) {
      this.canvas =
        typeof OffscreenCanvas !== 'undefined'
          ? new OffscreenCanvas(GRID_W, GRID_H)
          : Object.assign(document.createElement('canvas'), { width: GRID_W, height: GRID_H });
      this.ctx = this.canvas.getContext('2d', { willReadFrequently: true }) as
        | OffscreenCanvasRenderingContext2D
        | CanvasRenderingContext2D
        | null;
    }
    const ctx = this.ctx;
    if (!ctx) {
      return this.smoothed;
    }
    ctx.drawImage(video, 0, 0, GRID_W, GRID_H);
    const { data } = ctx.getImageData(0, 0, GRID_W, GRID_H);

    // Saturation mask.
    const mask = new Uint8Array(GRID_W * GRID_H);
    let hits = 0;
    for (let i = 0; i < mask.length; i++) {
      const r = data[i * 4];
      const g = data[i * 4 + 1];
      const b = data[i * 4 + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      if (max - min > 70 && max > 60) {
        mask[i] = 1;
        hits++;
      }
    }
    if (hits < 12) {
      // Cube (probably) out of frame; hold the last region but decay trust.
      if (this.smoothed) {
        this.smoothed = { ...this.smoothed, confidence: this.smoothed.confidence * 0.9 };
      }
      return this.smoothed;
    }

    // Largest connected component via simple flood fill.
    const visited = new Uint8Array(mask.length);
    let best = { count: 0, minX: 0, maxX: 0, minY: 0, maxY: 0 };
    const stack: number[] = [];
    for (let start = 0; start < mask.length; start++) {
      if (!mask[start] || visited[start]) {
        continue;
      }
      let count = 0;
      let minX = GRID_W;
      let maxX = 0;
      let minY = GRID_H;
      let maxY = 0;
      stack.push(start);
      visited[start] = 1;
      while (stack.length) {
        const p = stack.pop()!;
        count++;
        const px = p % GRID_W;
        const py = Math.floor(p / GRID_W);
        minX = Math.min(minX, px);
        maxX = Math.max(maxX, px);
        minY = Math.min(minY, py);
        maxY = Math.max(maxY, py);
        for (const q of [p - 1, p + 1, p - GRID_W, p + GRID_W]) {
          if (q >= 0 && q < mask.length && mask[q] && !visited[q]) {
            // Guard row wrap on horizontal neighbors.
            if (Math.abs((q % GRID_W) - px) <= 1) {
              visited[q] = 1;
              stack.push(q);
            }
          }
        }
      }
      if (count > best.count) {
        best = { count, minX, maxX, minY, maxY };
      }
    }

    const scaleX = video.videoWidth / GRID_W;
    const scaleY = video.videoHeight / GRID_H;
    const pad = 0.16;
    const w = (best.maxX - best.minX + 1) * scaleX;
    const h = (best.maxY - best.minY + 1) * scaleY;
    // Square-ish expansion around the center.
    const size = Math.max(w, h) * (1 + pad * 2);
    const cx = (best.minX + (best.maxX - best.minX + 1) / 2) * scaleX;
    const cy = (best.minY + (best.maxY - best.minY + 1) / 2) * scaleY;
    const raw: Region = {
      x: cx - size / 2,
      y: cy - size / 2,
      width: size,
      height: size,
      confidence: Math.min(1, best.count / 60),
    };

    this.smoothed = this.smoothed
      ? {
          x: this.smoothed.x + EMA_ALPHA * (raw.x - this.smoothed.x),
          y: this.smoothed.y + EMA_ALPHA * (raw.y - this.smoothed.y),
          width: this.smoothed.width + EMA_ALPHA * (raw.width - this.smoothed.width),
          height: this.smoothed.height + EMA_ALPHA * (raw.height - this.smoothed.height),
          confidence: raw.confidence,
        }
      : raw;
    return this.smoothed;
  }

  reset(): void {
    this.smoothed = undefined;
  }
}
