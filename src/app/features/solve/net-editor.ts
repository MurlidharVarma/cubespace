import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  signal,
} from '@angular/core';

import { FACES } from '../../core/cube/types';

const COLOR_VARS = [
  'var(--cube-white)',
  'var(--cube-red)',
  'var(--cube-green)',
  'var(--cube-yellow)',
  'var(--cube-orange)',
  'var(--cube-blue)',
];
const COLOR_NAMES = ['white', 'red', 'green', 'yellow', 'orange', 'blue'];

/** Net layout: grid positions (row, col of 3x3 blocks) per face U R F D L B. */
const FACE_BLOCK: Record<string, [number, number]> = {
  U: [0, 1],
  L: [1, 0],
  F: [1, 1],
  R: [1, 2],
  B: [1, 3],
  D: [2, 1],
};

/**
 * Tap-to-paint cube net editor. Centers are fixed (they anchor the color
 * scheme); every other sticker cycles through the palette color on tap.
 */
@Component({
  selector: 'cs-net-editor',
  templateUrl: './net-editor.html',
  styleUrl: './net-editor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NetEditor {
  /** 54 colors, face-major URFDLB. Two-way bindable. */
  readonly facelets = model.required<number[]>();
  readonly disabled = input(false);

  protected readonly palette = signal(2); // green feels friendly to start
  protected readonly colorVars = COLOR_VARS;
  protected readonly colorNames = COLOR_NAMES;

  protected readonly faces = computed(() =>
    FACES.map((face, f) => ({
      face,
      block: FACE_BLOCK[face],
      stickers: Array.from({ length: 9 }, (_, i) => {
        const index = f * 9 + i;
        return {
          index,
          isCenter: i === 4,
          color: this.facelets()[index],
        };
      }),
    })),
  );

  protected readonly counts = computed(() => {
    const counts = new Array<number>(6).fill(0);
    for (const c of this.facelets()) {
      counts[c]++;
    }
    return counts;
  });

  protected pick(color: number): void {
    this.palette.set(color);
  }

  protected paint(index: number): void {
    if (this.disabled() || index % 9 === 4) {
      return;
    }
    const next = [...this.facelets()];
    next[index] = this.palette();
    this.facelets.set(next);
  }
}
