import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';

import { FaceletCube } from '../../core/cube/facelet-cube';
import { parseAlg } from '../../core/cube/notation';
import { NOTATION_ENTRIES, NOTATION_MODIFIERS } from '../../data/lessons/notation.data';
import { CubeViewer3d } from '../../shared/cube-viewer/cube-viewer-3d';
import { Button } from '../../shared/ui/button';

@Component({
  selector: 'cs-notation-page',
  imports: [CubeViewer3d, Button],
  templateUrl: './notation-page.html',
  styleUrl: './notation-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotationPage {
  protected readonly entries = NOTATION_ENTRIES;
  protected readonly modifiers = NOTATION_MODIFIERS;
  protected readonly categories = [
    { key: 'face', label: 'Face turns' },
    { key: 'slice', label: 'Slice moves' },
    { key: 'rotation', label: 'Whole-cube rotations' },
    { key: 'wide', label: 'Wide turns' },
  ] as const;

  private readonly viewer = viewChild.required(CubeViewer3d);

  protected readonly state = signal(FaceletCube.solved());
  protected readonly modifier = signal<'' | "'" | '2'>('');
  protected readonly lastMove = signal('');
  protected readonly busy = signal(false);

  protected entriesFor(category: string) {
    return this.entries.filter((e) => e.category === category);
  }

  protected setModifier(suffix: string): void {
    if (suffix === '' || suffix === "'" || suffix === '2') {
      this.modifier.set(suffix);
    }
  }

  protected async play(symbol: string): Promise<void> {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    try {
      const notation = `${symbol}${this.modifier()}`;
      this.lastMove.set(notation);
      const [move] = parseAlg(notation);
      const next = this.state().apply(move);
      await this.viewer().animateMove(move, next, 380);
      this.state.set(next);
    } finally {
      this.busy.set(false);
    }
  }

  protected reset(): void {
    this.lastMove.set('');
    this.state.set(FaceletCube.solved());
  }
}
