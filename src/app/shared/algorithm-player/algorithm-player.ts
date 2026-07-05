import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';

import { FaceletCube } from '../../core/cube/facelet-cube';
import { invertMoves, moveToString, parseAlg } from '../../core/cube/notation';
import { Button } from '../ui/button';
import { Icon } from '../ui/icon';
import { CubeViewer3d } from '../cube-viewer/cube-viewer-3d';

const BASE_MOVE_MS = 320;

/**
 * 3D algorithm player with full transport: play/pause, step, scrub, speed.
 * Owns its own cube state so any number of players can coexist on a page.
 */
@Component({
  selector: 'cs-algorithm-player',
  imports: [Button, Icon, CubeViewer3d],
  templateUrl: './algorithm-player.html',
  styleUrl: './algorithm-player.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlgorithmPlayer {
  /** Algorithm to demonstrate, standard notation. */
  readonly alg = input.required<string>();
  /** Moves applied instantly before the algorithm starts (case setup). */
  readonly setup = input('');
  /** Explicit start state; overrides `setup` when provided. */
  readonly start = input<FaceletCube | undefined>(undefined);

  private readonly viewer = viewChild.required(CubeViewer3d);

  protected readonly moves = computed(() => parseAlg(this.alg()));
  protected readonly moveLabels = computed(() => this.moves().map(moveToString));
  private readonly baseCube = computed(
    () => this.start() ?? FaceletCube.solved().applyMoves(parseAlg(this.setup())),
  );

  protected readonly cursor = signal(0);
  protected readonly playing = signal(false);
  protected readonly busy = signal(false);
  protected readonly speed = signal(1);
  protected readonly speeds = [0.5, 1, 1.5, 2];

  protected readonly state = signal(FaceletCube.solved());

  private destroyed = false;

  constructor() {
    // Initialize on first run and reset whenever the algorithm/setup changes.
    effect(() => {
      this.alg();
      this.setup();
      this.start();
      this.playing.set(false);
      this.jumpTo(0);
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.playing.set(false);
    });
  }

  protected async togglePlay(): Promise<void> {
    if (this.playing()) {
      this.playing.set(false);
      return;
    }
    if (this.cursor() >= this.moves().length) {
      this.jumpTo(0);
    }
    this.playing.set(true);
    while (this.playing() && this.cursor() < this.moves().length && !this.destroyed) {
      await this.advance();
    }
    this.playing.set(false);
  }

  protected async stepForward(): Promise<void> {
    if (this.busy() || this.cursor() >= this.moves().length) {
      return;
    }
    this.playing.set(false);
    await this.advance();
  }

  protected async stepBack(): Promise<void> {
    if (this.busy() || this.cursor() === 0) {
      return;
    }
    this.playing.set(false);
    this.busy.set(true);
    try {
      const previousIndex = this.cursor() - 1;
      const previousState = this.baseCube().applyMoves(this.moves().slice(0, previousIndex));
      const inverse = invertMoves([this.moves()[previousIndex]]);
      await this.viewer().animateMove(inverse[0], previousState, this.moveDuration());
      this.state.set(previousState);
      this.cursor.set(previousIndex);
    } finally {
      this.busy.set(false);
    }
  }

  protected onScrub(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.playing.set(false);
    this.jumpTo(value);
  }

  protected jumpTo(index: number): void {
    const clamped = Math.max(0, Math.min(this.moves().length, index));
    this.state.set(this.baseCube().applyMoves(this.moves().slice(0, clamped)));
    this.cursor.set(clamped);
  }

  protected reset(): void {
    this.playing.set(false);
    this.jumpTo(0);
  }

  protected setSpeed(value: number): void {
    this.speed.set(value);
  }

  private async advance(): Promise<void> {
    this.busy.set(true);
    try {
      const move = this.moves()[this.cursor()];
      const next = this.state().apply(move);
      await this.viewer().animateMove(move, next, this.moveDuration());
      this.state.set(next);
      this.cursor.update((c) => c + 1);
    } finally {
      this.busy.set(false);
    }
  }

  private moveDuration(): number {
    return BASE_MOVE_MS / this.speed();
  }
}
