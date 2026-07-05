import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { FaceletCube } from '../../core/cube/facelet-cube';
import { invertMoves, moveToString } from '../../core/cube/notation';
import { getCase, groupSlugOf } from '../../data/algorithms';
import { SolveSessionService } from '../../core/services/solve-session.service';
import { CubeViewer3d } from '../../shared/cube-viewer/cube-viewer-3d';
import { Badge } from '../../shared/ui/badge';
import { Button } from '../../shared/ui/button';
import { Icon } from '../../shared/ui/icon';
import { ProgressRing } from '../../shared/ui/progress-ring';

const MOVE_MS = 340;

@Component({
  selector: 'cs-walkthrough-page',
  imports: [RouterLink, CubeViewer3d, Badge, Button, Icon, ProgressRing],
  templateUrl: './walkthrough-page.html',
  styleUrl: './walkthrough-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WalkthroughPage {
  private readonly session = inject(SolveSessionService);
  private readonly router = inject(Router);
  private readonly viewer = viewChild.required(CubeViewer3d);

  protected readonly plan = this.session.plan;

  /** Cube state at the start of each stage. */
  protected readonly stageStarts = computed<FaceletCube[]>(() => {
    const plan = this.plan();
    if (!plan) {
      return [];
    }
    const starts: FaceletCube[] = [];
    let cube = plan.start;
    for (const stage of plan.stages) {
      starts.push(cube);
      cube = stage.checkpoints.at(-1) ?? cube;
    }
    return starts;
  });

  protected readonly stageIdx = signal(0);
  protected readonly moveIdx = signal(0);
  protected readonly playing = signal(false);
  protected readonly busy = signal(false);
  protected readonly state = signal(FaceletCube.solved());

  protected readonly stage = computed(() => this.plan()?.stages[this.stageIdx()]);
  protected readonly stageCase = computed(() => {
    const ref = this.stage()?.caseRef;
    return ref ? getCase(ref) : undefined;
  });
  protected readonly moveLabels = computed(
    () => this.stage()?.moves.map(moveToString) ?? [],
  );
  protected readonly totalMoves = computed(
    () => this.plan()?.stages.reduce((n, s) => n + s.moves.length, 0) ?? 0,
  );
  protected readonly movesDone = computed(() => {
    const plan = this.plan();
    if (!plan) {
      return 0;
    }
    let done = 0;
    for (let i = 0; i < this.stageIdx(); i++) {
      done += plan.stages[i].moves.length;
    }
    return done + this.moveIdx();
  });
  protected readonly progress = computed(() =>
    this.totalMoves() ? (this.movesDone() / this.totalMoves()) * 100 : 0,
  );
  protected readonly finished = computed(() => {
    const plan = this.plan();
    return (
      !!plan &&
      this.stageIdx() === plan.stages.length - 1 &&
      this.moveIdx() === plan.stages[this.stageIdx()].moves.length
    );
  });

  private destroyed = false;

  constructor() {
    const plan = this.plan();
    if (!plan) {
      void this.router.navigate(['/solve']);
    } else {
      this.state.set(plan.start);
    }
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.playing.set(false);
    });
  }

  protected caseLink(ref: string): string[] {
    const c = getCase(ref);
    return c ? ['/algorithms', groupSlugOf(c), c.id] : ['/algorithms'];
  }

  protected jumpToStage(index: number): void {
    const plan = this.plan();
    if (!plan) {
      return;
    }
    this.playing.set(false);
    this.stageIdx.set(Math.max(0, Math.min(plan.stages.length - 1, index)));
    this.moveIdx.set(0);
    this.state.set(this.stageStarts()[this.stageIdx()]);
  }

  protected async next(): Promise<void> {
    const plan = this.plan();
    const stage = this.stage();
    if (!plan || !stage || this.busy()) {
      return;
    }
    if (this.moveIdx() >= stage.moves.length) {
      if (this.stageIdx() < plan.stages.length - 1) {
        this.jumpToStage(this.stageIdx() + 1);
      }
      return;
    }
    this.busy.set(true);
    try {
      const i = this.moveIdx();
      await this.viewer().animateMove(stage.moves[i], stage.checkpoints[i], MOVE_MS);
      this.state.set(stage.checkpoints[i]);
      this.moveIdx.set(i + 1);
      // Auto-advance into the next stage when this one is finished.
      if (this.moveIdx() === stage.moves.length && this.playing()) {
        if (this.stageIdx() < plan.stages.length - 1) {
          this.stageIdx.set(this.stageIdx() + 1);
          this.moveIdx.set(0);
        } else {
          this.playing.set(false);
        }
      }
    } finally {
      this.busy.set(false);
    }
  }

  protected async prev(): Promise<void> {
    const stage = this.stage();
    if (!stage || this.busy()) {
      return;
    }
    this.playing.set(false);
    if (this.moveIdx() === 0) {
      if (this.stageIdx() > 0) {
        this.jumpToStage(this.stageIdx() - 1);
      }
      return;
    }
    this.busy.set(true);
    try {
      const i = this.moveIdx() - 1;
      const target = i === 0 ? this.stageStarts()[this.stageIdx()] : stage.checkpoints[i - 1];
      const inverse = invertMoves([stage.moves[i]]);
      await this.viewer().animateMove(inverse[0], target, MOVE_MS);
      this.state.set(target);
      this.moveIdx.set(i);
    } finally {
      this.busy.set(false);
    }
  }

  protected async togglePlay(): Promise<void> {
    if (this.playing()) {
      this.playing.set(false);
      return;
    }
    this.playing.set(true);
    while (this.playing() && !this.finished() && !this.destroyed) {
      await this.next();
    }
    this.playing.set(false);
  }

  protected restart(): void {
    this.playing.set(false);
    this.jumpToStage(0);
  }

  protected solveAnother(): void {
    this.session.reset();
    void this.router.navigate(['/solve']);
  }
}
