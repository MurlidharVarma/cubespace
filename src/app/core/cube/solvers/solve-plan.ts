import { FaceletCube } from '../facelet-cube';
import { Move } from '../types';

export type SolveMethod = 'lbl' | 'cfop';

export interface SolveStage {
  id: string;
  label: string;
  /** Links into the algorithm library ('oll-27', 'f2l-06', 'lbl-sune'…). */
  caseRef?: string;
  explanation: string;
  moves: Move[];
  /** Expected cube state after each move — drives AR move verification. */
  checkpoints: FaceletCube[];
}

export interface SolvePlan {
  method: SolveMethod;
  /** The state the plan starts from. */
  start: FaceletCube;
  stages: SolveStage[];
}

export class SolveError extends Error {
  constructor(
    message: string,
    readonly stageId: string,
  ) {
    super(`[${stageId}] ${message}`);
  }
}

/**
 * Mutable cube with a move log — the working surface of the stage solvers.
 * Stages are cut from the log via `beginStage`/`endStage`.
 */
export class WorkingCube {
  private log: Move[] = [];
  private stageStart = 0;

  constructor(public cube: FaceletCube) {}

  apply(moves: readonly Move[]): void {
    for (const move of moves) {
      this.cube = this.cube.apply(move);
      this.log.push(move);
    }
  }

  beginStage(): FaceletCube {
    this.stageStart = this.log.length;
    return this.cube;
  }

  endStage(
    id: string,
    label: string,
    explanation: string,
    stageStartCube: FaceletCube,
    caseRef?: string,
  ): SolveStage {
    const moves = this.log.slice(this.stageStart);
    const checkpoints: FaceletCube[] = [];
    let cube = stageStartCube;
    for (const move of moves) {
      cube = cube.apply(move);
      checkpoints.push(cube);
    }
    return { id, label, caseRef, explanation, moves, checkpoints };
  }
}

/** Throws unless the plan's stages chain correctly and end solved. */
export function validatePlan(plan: SolvePlan): void {
  let cube = plan.start;
  for (const stage of plan.stages) {
    for (let i = 0; i < stage.moves.length; i++) {
      cube = cube.apply(stage.moves[i]);
      if (!cube.equals(stage.checkpoints[i])) {
        throw new SolveError(`checkpoint ${i} mismatch`, stage.id);
      }
    }
  }
  if (!cube.isSolved()) {
    throw new SolveError('plan does not end solved', 'final');
  }
}

export function planMoveCount(plan: SolvePlan): number {
  return plan.stages.reduce((sum, s) => sum + s.moves.length, 0);
}
