import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ProgressService } from '../../core/services/progress.service';
import { caseState, getGroup } from '../../data/algorithms';
import { AlgorithmCase } from '../../data/schema';
import { CaseDiagram } from '../../shared/cube-2d/case-diagram';
import { Badge } from '../../shared/ui/badge';
import { Icon } from '../../shared/ui/icon';

@Component({
  selector: 'cs-group-page',
  imports: [RouterLink, Badge, Icon, CaseDiagram],
  templateUrl: './group-page.html',
  styleUrl: './group-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GroupPage {
  readonly group = input.required<string>();

  protected readonly progress = inject(ProgressService);

  protected readonly query = signal('');
  protected readonly activeSubgroup = signal<string | null>(null);

  protected readonly cases = computed(() => getGroup(this.group().toLowerCase()) ?? []);
  protected readonly groupName = computed(() => this.group().toUpperCase());
  protected readonly subgroups = computed(() => [
    ...new Set(this.cases().map((c) => c.subgroup)),
  ]);

  protected readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const sub = this.activeSubgroup();
    return this.cases().filter(
      (c) =>
        (!sub || c.subgroup === sub) &&
        (!q ||
          c.name.toLowerCase().includes(q) ||
          c.id.includes(q) ||
          c.moves.toLowerCase().includes(q)),
    );
  });

  protected readonly diagramMode = computed(() =>
    this.group().toLowerCase() === 'f2l' ? ('corner' as const) : ('top' as const),
  );

  protected stateOf(c: AlgorithmCase) {
    return caseState(c);
  }

  protected onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected toggleSubgroup(sub: string): void {
    this.activeSubgroup.update((cur) => (cur === sub ? null : sub));
  }

  protected toggleFavorite(event: Event, id: string): void {
    event.preventDefault();
    event.stopPropagation();
    this.progress.toggleFavorite(id);
  }
}
