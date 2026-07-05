import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ProgressService } from '../../core/services/progress.service';
import { casePlayAlg, caseState, getCase } from '../../data/algorithms';
import { AlgorithmPlayer } from '../../shared/algorithm-player/algorithm-player';
import { CaseDiagram } from '../../shared/cube-2d/case-diagram';
import { Badge } from '../../shared/ui/badge';
import { Button } from '../../shared/ui/button';
import { Icon } from '../../shared/ui/icon';

@Component({
  selector: 'cs-case-detail-page',
  imports: [RouterLink, AlgorithmPlayer, CaseDiagram, Badge, Button, Icon],
  templateUrl: './case-detail-page.html',
  styleUrl: './case-detail-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CaseDetailPage {
  readonly group = input.required<string>();
  readonly caseId = input.required<string>();

  protected readonly progress = inject(ProgressService);

  protected readonly algCase = computed(() => getCase(this.caseId()));
  protected readonly state = computed(() => {
    const c = this.algCase();
    return c ? caseState(c) : undefined;
  });
  protected readonly playAlg = computed(() => {
    const c = this.algCase();
    return c ? casePlayAlg(c) : '';
  });
  protected readonly mirror = computed(() => {
    const id = this.algCase()?.mirrorId;
    return id ? getCase(id) : undefined;
  });
  protected readonly diagramMode = computed(() =>
    this.group().toLowerCase() === 'f2l' ? ('corner' as const) : ('top' as const),
  );
  protected readonly status = computed(() => {
    this.progress.caseStatuses();
    return this.progress.caseStatus(this.caseId());
  });
}
