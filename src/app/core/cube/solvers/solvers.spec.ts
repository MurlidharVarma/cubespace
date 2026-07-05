import { describe, expect, it } from 'vitest';

import { FaceletCube } from '../facelet-cube';
import { Move, MoveBase, TurnCount } from '../types';
import { solveCross } from './cross-search';
import { solveCfop } from './cfop-solver';
import { solveLbl } from './lbl-solver';
import { planMoveCount, validatePlan } from './solve-plan';
import { centerColor, findEdge } from './solver-utils';

const env = (globalThis as { process?: { env?: Record<string, string> } }).process?.env;
const SOAK = env?.['SOAK'] === '1';
const SCRAMBLES = SOAK ? 1000 : 100;

function randomScramble(seed: number, length = 25): Move[] {
  let state = seed;
  const next = () => {
    state = (state * 48271) % 2147483647;
    return state;
  };
  const bases: MoveBase[] = ['U', 'R', 'F', 'D', 'L', 'B'];
  const moves: Move[] = [];
  let last = -1;
  while (moves.length < length) {
    const f = next() % 6;
    if (f === last) {
      continue;
    }
    last = f;
    moves.push({ base: bases[f], turns: ((next() % 3) + 1) as TurnCount, wide: false });
  }
  return moves;
}

function crossSolved(cube: FaceletCube): boolean {
  const cross = centerColor(cube, 'D');
  const sides = ['R', 'F', 'L', 'B'] as const;
  return sides.every((f) => {
    const e = findEdge(cube, cross, centerColor(cube, f));
    const homeSlot = { R: 'DR', F: 'DF', L: 'DL', B: 'DB' }[f];
    return e.slot === homeSlot && cube.facelets[e.facelets[0]] === cross;
  });
}

describe('cross search', () => {
  it('finds a <=8 move cross for 200 random scrambles', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const cube = FaceletCube.solved().applyMoves(randomScramble(seed));
      const result = solveCross(cube);
      expect(result, `seed ${seed}`).toBeDefined();
      expect(result!.moves.length, `seed ${seed}`).toBeLessThanOrEqual(8);
      expect(crossSolved(cube.applyMoves(result!.moves)), `seed ${seed}`).toBe(true);
    }
  });
});

describe(`LBL solver (soak x${SCRAMBLES})`, () => {
  it(
    'solves every scramble with a valid, bounded plan',
    () => {
      for (let seed = 1; seed <= SCRAMBLES; seed++) {
        const start = FaceletCube.solved().applyMoves(randomScramble(seed * 7 + 1));
        const plan = solveLbl(start);
        validatePlan(plan);
        expect(planMoveCount(plan), `seed ${seed}`).toBeLessThan(220);
      }
    },
    120000,
  );
});

describe(`CFOP solver (soak x${SCRAMBLES})`, () => {
  it(
    'solves every scramble with a valid, bounded plan',
    () => {
      for (let seed = 1; seed <= SCRAMBLES; seed++) {
        const start = FaceletCube.solved().applyMoves(randomScramble(seed * 13 + 5));
        const plan = solveCfop(start);
        validatePlan(plan);
        // Counts include whole-cube rotations, not just face turns.
        expect(planMoveCount(plan), `seed ${seed}`).toBeLessThan(120);
      }
    },
    120000,
  );

  it('produces stages that link into the algorithm library', () => {
    const start = FaceletCube.solved().applyMoves(randomScramble(424242));
    const plan = solveCfop(start);
    const withRefs = plan.stages.filter((s) => s.caseRef);
    expect(withRefs.length).toBeGreaterThan(0);
  });
});
