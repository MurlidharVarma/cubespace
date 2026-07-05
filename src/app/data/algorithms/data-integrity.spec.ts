import { describe, expect, it } from 'vitest';

import { validateCube } from '../../core/cube/cubie-cube';
import { FaceletCube } from '../../core/cube/facelet-cube';
import { parseAlg } from '../../core/cube/notation';
import { normalizeOrientation } from '../../core/cube/orientation';
import { AlgorithmCase } from '../schema';
import { ALGORITHM_GROUPS, casePlayAlg, caseState, CFOP_SOLVED, getCase } from './index';
import { F2L_CASES } from './f2l.data';
import { LBL_CASES } from './lbl.data';
import { OLL_CASES } from './oll.data';
import { PLL_CASES } from './pll.data';

const U_FACE = Array.from({ length: 9 }, (_, i) => i);
const TOP_ROWS = [9, 10, 11, 18, 19, 20, 36, 37, 38, 45, 46, 47];
const FR_SLOT = [12, 15, 23, 26, 29];

const LAST_LAYER = new Set([...U_FACE, ...TOP_ROWS]);
const F2L_ALLOWED = new Set([...LAST_LAYER, ...FR_SLOT]);

function allCases(): AlgorithmCase[] {
  return Object.values(ALGORITHM_GROUPS).flat();
}

/** Positions where the state differs from the CFOP solved cube. */
function diffPositions(state: FaceletCube): number[] {
  return [...state.facelets].flatMap((c, i) => (c !== CFOP_SOLVED.facelets[i] ? [i] : []));
}

/** Canonical string of a last-layer state, minimized over the 4 U rotations. */
function canonicalUnderAUF(state: FaceletCube): string {
  const variants: string[] = [];
  let cube = state;
  for (let i = 0; i < 4; i++) {
    variants.push(cube.toString());
    cube = cube.apply({ base: 'U', turns: 1, wide: false });
  }
  return variants.sort()[0];
}

describe('algorithm data integrity', () => {
  it('has exactly 41 F2L, 57 OLL, 21 PLL cases', () => {
    expect(F2L_CASES).toHaveLength(41);
    expect(OLL_CASES).toHaveLength(57);
    expect(PLL_CASES).toHaveLength(21);
    expect(LBL_CASES.length).toBeGreaterThanOrEqual(7);
  });

  it('has globally unique ids', () => {
    const ids = allCases().map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('parses every algorithm and alternative', () => {
    for (const c of allCases()) {
      expect(() => parseAlg(c.moves), c.id).not.toThrow();
      for (const alt of c.alternatives ?? []) {
        expect(() => parseAlg(alt), `${c.id} alt`).not.toThrow();
      }
    }
  });

  it('mirror references point to existing cases in the same group', () => {
    for (const c of allCases()) {
      if (c.mirrorId) {
        const mirror = getCase(c.mirrorId);
        expect(mirror, `${c.id} -> ${c.mirrorId}`).toBeDefined();
        expect(mirror?.group, c.id).toBe(c.group);
      }
    }
  });

  it('every case state is a solvable cube', () => {
    for (const c of allCases()) {
      const whiteTop = normalizeOrientation(caseState(c));
      expect(validateCube(whiteTop).ok, c.id).toBe(true);
    }
  });

  it('every play algorithm solves its own case state', () => {
    for (const c of allCases()) {
      const solvedish = caseState(c).applyMoves(parseAlg(casePlayAlg(c)));
      // Normalize away any trailing whole-cube rotation the alg may leave.
      const normalized = normalizeOrientation(solvedish);
      expect(normalized.isSolved(), c.id).toBe(true);
    }
  });

  it('F2L cases touch only the last layer and the FR slot', () => {
    for (const c of F2L_CASES) {
      const outside = diffPositions(caseState(c)).filter((i) => !F2L_ALLOWED.has(i));
      expect(outside, c.id).toEqual([]);
    }
  });

  it('OLL cases keep the first two layers intact', () => {
    for (const c of OLL_CASES) {
      const outside = diffPositions(caseState(c)).filter((i) => !LAST_LAYER.has(i));
      expect(outside, c.id).toEqual([]);
    }
  });

  it('OLL cases are pairwise distinct as orientation patterns', () => {
    const seen = new Map<string, string>();
    for (const c of OLL_CASES) {
      // Orientation pattern: which last-layer positions currently show yellow.
      const state = caseState(c);
      const yellow = CFOP_SOLVED.facelets[4]; // U center color in this frame
      const pattern = state;
      // Reduce to orientation only: replace non-yellow stickers with a marker.
      const signature = canonicalUnderAUF(
        FaceletCube.fromFacelets(
          [...pattern.facelets].map((color, i) =>
            LAST_LAYER.has(i) ? (color === yellow ? yellow : (yellow + 1) % 6) : color,
          ),
        ),
      );
      expect(seen.has(signature), `${c.id} duplicates ${seen.get(signature)}`).toBe(false);
      seen.set(signature, c.id);
    }
  });

  it('PLL cases have an oriented last layer and are pairwise distinct', () => {
    const seen = new Map<string, string>();
    const yellow = CFOP_SOLVED.facelets[4];
    for (const c of PLL_CASES) {
      const state = caseState(c);
      const outside = diffPositions(state).filter((i) => !LAST_LAYER.has(i));
      expect(outside, c.id).toEqual([]);
      for (const i of U_FACE) {
        expect(state.facelets[i], `${c.id} U facelet ${i}`).toBe(yellow);
      }
      const signature = canonicalUnderAUF(state);
      expect(seen.has(signature), `${c.id} duplicates ${seen.get(signature)}`).toBe(false);
      seen.set(signature, c.id);
    }
  });
});
