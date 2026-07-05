import { OLL_CASES } from '../../../data/algorithms/oll.data';
import { caseState } from '../../../data/algorithms';
import { FaceletCube } from '../facelet-cube';
import { move } from '../solvers/solver-utils';

/** U face + the four top side rows — the last-layer sticker positions. */
const LL_POSITIONS = [
  0, 1, 2, 3, 4, 5, 6, 7, 8,
  9, 10, 11, 18, 19, 20, 36, 37, 38, 45, 46, 47,
];

/** '1' where the sticker shows the top (U-center) color. Frame-independent. */
export function ollPattern(cube: FaceletCube): string {
  const top = cube.facelets[4];
  let pattern = '';
  for (const i of LL_POSITIONS) {
    pattern += cube.facelets[i] === top ? '1' : '0';
  }
  return pattern;
}

export interface OllMatch {
  caseId: string;
  /** U quarter-turns to apply before the algorithm. */
  preAuf: number;
}

let ollMap: Map<string, OllMatch> | undefined;

function buildMap(): Map<string, OllMatch> {
  const map = new Map<string, OllMatch>();
  for (const c of OLL_CASES) {
    // The case is recognized in any of the four U spins; preAuf turns the
    // live cube into the exact state the algorithm expects.
    let state = caseState(c);
    for (let spin = 0; spin < 4; spin++) {
      const key = ollPattern(state);
      if (!map.has(key)) {
        // From a state U^spin(case), applying U^(4-spin) restores the case.
        map.set(key, { caseId: c.id, preAuf: (4 - spin) % 4 });
      }
      state = state.apply(move('U'));
    }
  }
  return map;
}

export const ORIENTED = 'oriented';

/**
 * Recognize the OLL case of a cube with F2L solved. Returns ORIENTED when
 * the last layer is already oriented, undefined when nothing matches
 * (indicating an invalid state or unsolved F2L).
 */
export function recognizeOll(cube: FaceletCube): OllMatch | typeof ORIENTED | undefined {
  const pattern = ollPattern(cube);
  if (!pattern.slice(0, 9).includes('0')) {
    return ORIENTED;
  }
  ollMap ??= buildMap();
  return ollMap.get(pattern);
}
