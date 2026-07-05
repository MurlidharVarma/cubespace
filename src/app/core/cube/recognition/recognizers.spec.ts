import { describe, expect, it } from 'vitest';

import { caseState } from '../../../data/algorithms';
import { F2L_CASES } from '../../../data/algorithms/f2l.data';
import { OLL_CASES } from '../../../data/algorithms/oll.data';
import { PLL_CASES } from '../../../data/algorithms/pll.data';
import { move } from '../solvers/solver-utils';
import { PAIR_SOLVED, recognizeF2l } from './f2l-recognizer';
import { ORIENTED, recognizeOll } from './oll-recognizer';
import { PERMUTED, recognizePll } from './pll-recognizer';
import { CFOP_SOLVED } from '../../../data/algorithms';

describe('recognizers (exhaustive over all cases x 4 AUFs)', () => {
  it('recognizes every OLL case at every U spin', () => {
    for (const c of OLL_CASES) {
      let state = caseState(c);
      for (let spin = 0; spin < 4; spin++) {
        const match = recognizeOll(state);
        expect(match, `${c.id} spin ${spin}`).not.toBe(undefined);
        expect(match, `${c.id} spin ${spin}`).not.toBe(ORIENTED);
        if (match !== undefined && match !== ORIENTED) {
          expect(match.caseId, `${c.id} spin ${spin}`).toBe(c.id);
        }
        state = state.apply(move('U'));
      }
    }
  });

  it('recognizes every PLL case at every U spin', () => {
    for (const c of PLL_CASES) {
      let state = caseState(c);
      for (let spin = 0; spin < 4; spin++) {
        const match = recognizePll(state);
        expect(match, `${c.id} spin ${spin}`).not.toBe(undefined);
        expect(match, `${c.id} spin ${spin}`).not.toBe(PERMUTED);
        if (match !== undefined && match !== PERMUTED) {
          expect(match.caseId, `${c.id} spin ${spin}`).toBe(c.id);
        }
        state = state.apply(move('U'));
      }
    }
  });

  it('recognizes every F2L case at every U spin', () => {
    for (const c of F2L_CASES) {
      let state = caseState(c);
      for (let spin = 0; spin < 4; spin++) {
        const match = recognizeF2l(state);
        expect(match, `${c.id} spin ${spin}`).not.toBe(undefined);
        expect(match, `${c.id} spin ${spin}`).not.toBe(PAIR_SOLVED);
        if (match !== undefined && match !== PAIR_SOLVED) {
          expect(match.caseId, `${c.id} spin ${spin}`).toBe(c.id);
        }
        state = state.apply(move('U'));
      }
    }
  });

  it('reports the solved states', () => {
    expect(recognizeOll(CFOP_SOLVED)).toBe(ORIENTED);
    expect(recognizePll(CFOP_SOLVED)).toBe(PERMUTED);
    expect(recognizeF2l(CFOP_SOLVED)).toBe(PAIR_SOLVED);
  });
});
