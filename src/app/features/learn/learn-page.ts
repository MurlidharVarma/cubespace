import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ProgressService } from '../../core/services/progress.service';
import { BEGINNER_LESSONS } from '../../data/lessons/beginner-method.data';
import { Badge } from '../../shared/ui/badge';
import { Card } from '../../shared/ui/card';
import { Icon } from '../../shared/ui/icon';
import { ProgressRing } from '../../shared/ui/progress-ring';

@Component({
  selector: 'cs-learn-page',
  imports: [RouterLink, Badge, Card, Icon, ProgressRing],
  templateUrl: './learn-page.html',
  styleUrl: './learn-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LearnPage {
  protected readonly progress = inject(ProgressService);
  protected readonly lessons = BEGINNER_LESSONS;

  protected doneCount(): number {
    return this.lessons.filter((l) => this.progress.lessonsDone().has(l.id)).length;
  }

  protected donePercent(): number {
    return (this.doneCount() / this.lessons.length) * 100;
  }
}
