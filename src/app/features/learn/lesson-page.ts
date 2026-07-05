import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { invertAlg } from '../../core/cube/notation';
import { ProgressService } from '../../core/services/progress.service';
import { BEGINNER_LESSONS, lessonByOrder } from '../../data/lessons/beginner-method.data';
import { AlgorithmPlayer } from '../../shared/algorithm-player/algorithm-player';
import { Button } from '../../shared/ui/button';
import { Icon } from '../../shared/ui/icon';
import { Stepper } from '../../shared/ui/stepper';

@Component({
  selector: 'cs-lesson-page',
  imports: [RouterLink, AlgorithmPlayer, Button, Icon, Stepper],
  templateUrl: './lesson-page.html',
  styleUrl: './lesson-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LessonPage {
  /** Route param (1-based step order). */
  readonly stepId = input.required<string>();

  private readonly router = inject(Router);
  protected readonly progress = inject(ProgressService);

  protected readonly stepLabels = BEGINNER_LESSONS.map((l) => l.title);
  protected readonly order = computed(() => {
    const n = Number(this.stepId());
    return Number.isFinite(n) ? Math.max(1, Math.min(BEGINNER_LESSONS.length, n)) : 1;
  });
  protected readonly lesson = computed(() => lessonByOrder(this.order()));
  protected readonly isDone = computed(() => {
    this.progress.lessonsDone();
    const l = this.lesson();
    return l ? this.progress.isLessonDone(l.id) : false;
  });

  /**
   * Demos start from the state their algorithm un-does, so they end at the
   * goal — in the lesson frame (yellow top, white down), hence the z2.
   */
  protected demoSetup(alg: string, setup: string): string {
    return `z2 ${setup || invertAlg(alg)}`;
  }

  protected goTo(order: number): void {
    void this.router.navigate(['/learn/beginner', order]);
  }

  protected toggleDone(): void {
    const l = this.lesson();
    if (l) {
      this.progress.markLessonDone(l.id, !this.isDone());
    }
  }
}
