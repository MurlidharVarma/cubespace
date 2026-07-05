import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { validateCube } from '../../core/cube/cubie-cube';
import { FaceletCube } from '../../core/cube/facelet-cube';
import { SolveMethod } from '../../core/cube/solvers/solve-plan';
import { Move, MoveBase, TurnCount } from '../../core/cube/types';
import { SolveSessionService } from '../../core/services/solve-session.service';
import { Badge } from '../../shared/ui/badge';
import { Button } from '../../shared/ui/button';
import { Card } from '../../shared/ui/card';
import { Icon } from '../../shared/ui/icon';
import { NetEditor } from './net-editor';

function randomScramble(length = 25): Move[] {
  const bases: MoveBase[] = ['U', 'R', 'F', 'D', 'L', 'B'];
  const moves: Move[] = [];
  let last = -1;
  while (moves.length < length) {
    const f = Math.floor(Math.random() * 6);
    if (f === last) {
      continue;
    }
    last = f;
    moves.push({
      base: bases[f],
      turns: (Math.floor(Math.random() * 3) + 1) as TurnCount,
      wide: false,
    });
  }
  return moves;
}

@Component({
  selector: 'cs-solve-setup-page',
  imports: [RouterLink, Badge, Button, Card, Icon, NetEditor],
  templateUrl: './solve-setup-page.html',
  styleUrl: './solve-setup-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SolveSetupPage {
  private readonly session = inject(SolveSessionService);
  private readonly router = inject(Router);

  protected readonly facelets = signal<number[]>([...FaceletCube.solved().facelets]);
  protected readonly method = signal<SolveMethod>('lbl');
  protected readonly error = signal('');

  protected readonly validation = computed(() => {
    try {
      return validateCube(FaceletCube.fromFacelets(this.facelets()));
    } catch (e) {
      return { ok: false, reason: (e as Error).message };
    }
  });

  protected readonly isSolvedState = computed(() =>
    FaceletCube.fromFacelets(this.facelets()).isSolved(),
  );

  protected reset(): void {
    this.facelets.set([...FaceletCube.solved().facelets]);
    this.error.set('');
  }

  protected scramble(): void {
    const cube = FaceletCube.solved().applyMoves(randomScramble());
    this.facelets.set([...cube.facelets]);
    this.error.set('');
  }

  protected setMethod(m: SolveMethod): void {
    this.method.set(m);
  }

  protected start(): void {
    if (!this.validation().ok || this.isSolvedState()) {
      return;
    }
    try {
      this.session.enteredCube.set(FaceletCube.fromFacelets(this.facelets()));
      this.session.method.set(this.method());
      this.session.buildPlan();
      void this.router.navigate(['/solve/walkthrough']);
    } catch (e) {
      this.error.set(
        `Something went wrong building the solution: ${(e as Error).message}. ` +
          'Please double-check the colors you entered.',
      );
    }
  }
}
