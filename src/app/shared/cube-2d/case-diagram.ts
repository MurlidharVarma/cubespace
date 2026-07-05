import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { FaceletCube } from '../../core/cube/facelet-cube';

const COLOR_VARS = [
  'var(--cube-white)',
  'var(--cube-red)',
  'var(--cube-green)',
  'var(--cube-yellow)',
  'var(--cube-orange)',
  'var(--cube-blue)',
  'var(--cs-border)', // index 6: dimmed sticker in orientation-only view
];

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
}

const CELL = 26;
const GAP = 3;
const RING = 10;

function faceRects(
  facelets: Uint8Array,
  indices: number[],
  originX: number,
  originY: number,
): Rect[] {
  return indices.map((idx, k) => ({
    x: originX + (k % 3) * (CELL + GAP),
    y: originY + Math.floor(k / 3) * (CELL + GAP),
    w: CELL,
    h: CELL,
    fill: COLOR_VARS[facelets[idx]],
  }));
}

/**
 * Flat case diagrams:
 *  - 'top': the standard last-layer view — U face plus the adjacent side
 *    sticker strips (B above, F below, L left, R right).
 *  - 'corner': unfolded U/F/R corner view for F2L cases.
 */
@Component({
  selector: 'cs-case-diagram',
  template: `
    <svg [attr.viewBox]="viewBox()" role="img" [attr.aria-label]="label()">
      @for (r of rects(); track $index) {
        <rect
          [attr.x]="r.x"
          [attr.y]="r.y"
          [attr.width]="r.w"
          [attr.height]="r.h"
          [attr.fill]="r.fill"
          rx="3.5"
        />
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }

    svg {
      width: 100%;
      height: auto;
      display: block;
    }

    rect {
      stroke: rgb(6 8 18 / 55%);
      stroke-width: 1;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CaseDiagram {
  readonly cube = input.required<FaceletCube>();
  readonly mode = input<'top' | 'corner'>('top');
  readonly label = input('Case diagram');
  /**
   * Orientation-only view (OLL style): show only the top color, gray out
   * everything else.
   */
  readonly dim = input(false);

  protected readonly viewBox = computed(() => {
    const faceSize = 3 * CELL + 2 * GAP;
    if (this.mode() === 'corner') {
      const size = 2 * faceSize + 4 * GAP;
      return `0 0 ${size} ${size}`;
    }
    const size = faceSize + 2 * (RING + 2 * GAP);
    return `0 0 ${size} ${size}`;
  });

  protected readonly rects = computed<Rect[]>(() => {
    let f = this.cube().facelets;
    if (this.dim()) {
      const top = f[4]; // U center color
      f = f.map((c) => (c === top ? c : 6)) as Uint8Array;
    }
    const faceSize = 3 * CELL + 2 * GAP;

    if (this.mode() === 'corner') {
      // U above F; R to the right of F.
      const rects: Rect[] = [];
      const off = faceSize + 4 * GAP;
      rects.push(...faceRects(f, [0, 1, 2, 3, 4, 5, 6, 7, 8], 0, 0)); // U
      rects.push(...faceRects(f, [18, 19, 20, 21, 22, 23, 24, 25, 26], 0, off)); // F
      rects.push(...faceRects(f, [9, 10, 11, 12, 13, 14, 15, 16, 17], off, off)); // R
      return rects;
    }

    // Top view with side rings.
    const rects: Rect[] = [];
    const o = RING + 2 * GAP; // origin of the U face
    rects.push(...faceRects(f, [0, 1, 2, 3, 4, 5, 6, 7, 8], o, o));

    const strip = (
      indices: [number, number, number],
      pos: (k: number) => { x: number; y: number; w: number; h: number },
    ) => {
      indices.forEach((idx, k) => {
        rects.push({ ...pos(k), fill: COLOR_VARS[f[idx]] });
      });
    };

    const at = (k: number) => o + k * (CELL + GAP);
    // B strip above U (left-to-right: B3 B2 B1).
    strip([47, 46, 45], (k) => ({ x: at(k), y: 0, w: CELL, h: RING }));
    // F strip below U (F1 F2 F3).
    strip([18, 19, 20], (k) => ({ x: at(k), y: o + faceSize + GAP, w: CELL, h: RING }));
    // L strip left of U (top-to-bottom: L1 L2 L3).
    strip([36, 37, 38], (k) => ({ x: 0, y: at(k), w: RING, h: CELL }));
    // R strip right of U (top-to-bottom: R3 R2 R1).
    strip([11, 10, 9], (k) => ({ x: o + faceSize + GAP, y: at(k), w: RING, h: CELL }));
    return rects;
  });
}
