import { describe, expect, it } from 'vitest';
import { initialize, scramble, solve } from 'cube-solver';

import { FaceletCube } from './facelet-cube';
import { parseAlg } from './notation';

/**
 * Integration test for the cube-solver library (used inside the worker):
 * random scramble -> our engine applies it -> library solves it -> our
 * engine confirms solved. This also cross-checks our move engine against an
 * independent implementation.
 */
describe('cube-solver integration', () => {
  it('solves random scrambles that our engine confirms', () => {
    initialize('kociemba');
    for (let i = 0; i < 5; i++) {
      const scrambleAlg = scramble('3x3');
      const solution = solve(scrambleAlg, 'kociemba');
      const cube = FaceletCube.solved()
        .applyMoves(parseAlg(scrambleAlg))
        .applyMoves(parseAlg(solution));
      expect(cube.isSolved(), `scramble "${scrambleAlg}" + solution "${solution}"`).toBe(true);
    }
  }, 30000);
});
