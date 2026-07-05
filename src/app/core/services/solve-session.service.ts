import { Injectable, signal } from '@angular/core';

import { FaceletCube } from '../cube/facelet-cube';
import { normalizeOrientation, YELLOW_TOP_CENTERS } from '../cube/orientation';
import { solveCfop } from '../cube/solvers/cfop-solver';
import { solveLbl } from '../cube/solvers/lbl-solver';
import { SolveMethod, SolvePlan } from '../cube/solvers/solve-plan';

/**
 * Carries the entered cube state and chosen method from the setup page (or
 * the camera scanner) to the walkthrough / AR guidance.
 */
@Injectable({ providedIn: 'root' })
export class SolveSessionService {
  readonly enteredCube = signal<FaceletCube | null>(null);
  readonly method = signal<SolveMethod>('lbl');
  readonly plan = signal<SolvePlan | null>(null);

  /** Build a plan for the entered cube; throws SolveError on failure. */
  buildPlan(): SolvePlan {
    const cube = this.enteredCube();
    if (!cube) {
      throw new Error('No cube state entered');
    }
    // Solvers expect the cross color (white) on the bottom.
    const start = normalizeOrientation(cube, YELLOW_TOP_CENTERS);
    const plan = this.method() === 'cfop' ? solveCfop(start) : solveLbl(start);
    this.plan.set(plan);
    return plan;
  }

  reset(): void {
    this.enteredCube.set(null);
    this.plan.set(null);
  }
}
