import { computed, effect, inject, Injectable, signal } from '@angular/core';

import { StorageService } from './storage.service';

export type CaseStatus = 'learning' | 'learned';

interface ProgressState {
  lessonsDone: string[];
  cases: Record<string, CaseStatus>;
}

/** Favorites + learned states + lesson completion, persisted per device. */
@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly storage = inject(StorageService);

  private readonly favoritesState = signal<ReadonlySet<string>>(
    new Set(this.storage.read<string[]>('favorites', [])),
  );
  private readonly progressState = signal<ProgressState>(
    this.storage.read<ProgressState>('progress', { lessonsDone: [], cases: {} }),
  );

  readonly favorites = this.favoritesState.asReadonly();
  readonly lessonsDone = computed(() => new Set(this.progressState().lessonsDone));
  readonly caseStatuses = computed(() => this.progressState().cases);

  constructor() {
    effect(() => {
      this.storage.write('favorites', [...this.favoritesState()]);
    });
    effect(() => {
      this.storage.write('progress', this.progressState());
    });
  }

  isFavorite(caseId: string): boolean {
    return this.favoritesState().has(caseId);
  }

  toggleFavorite(caseId: string): void {
    this.favoritesState.update((old) => {
      const next = new Set(old);
      if (next.has(caseId)) {
        next.delete(caseId);
      } else {
        next.add(caseId);
      }
      return next;
    });
  }

  caseStatus(caseId: string): CaseStatus | undefined {
    return this.progressState().cases[caseId];
  }

  cycleCaseStatus(caseId: string): void {
    this.progressState.update((state) => {
      const cases = { ...state.cases };
      const current = cases[caseId];
      if (current === undefined) {
        cases[caseId] = 'learning';
      } else if (current === 'learning') {
        cases[caseId] = 'learned';
      } else {
        delete cases[caseId];
      }
      return { ...state, cases };
    });
  }

  isLessonDone(stepId: string): boolean {
    return this.progressState().lessonsDone.includes(stepId);
  }

  markLessonDone(stepId: string, done: boolean): void {
    this.progressState.update((state) => {
      const set = new Set(state.lessonsDone);
      if (done) {
        set.add(stepId);
      } else {
        set.delete(stepId);
      }
      return { ...state, lessonsDone: [...set] };
    });
  }

  resetAll(): void {
    this.favoritesState.set(new Set());
    this.progressState.set({ lessonsDone: [], cases: {} });
  }
}
