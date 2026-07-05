import { PLL_CASES } from '../../../data/algorithms/pll.data';
import { CFOP_SOLVED } from '../../../data/algorithms';
import { FaceletCube } from '../facelet-cube';
import { invertMoves, parseAlg } from '../notation';
import { Face, FACES, Move, TurnCount } from '../types';
import { centerColor, move } from '../solvers/solver-utils';

/** Top side rows in ring order F -> R -> B -> L (left-to-right per face). */
const RING_ROWS: [Face, [number, number, number]][] = [
  ['F', [18, 19, 20]],
  ['R', [9, 10, 11]],
  ['B', [45, 46, 47]],
  ['L', [36, 37, 38]],
];

/**
 * Permutation signature: each top side sticker encoded as the ring offset
 * between the face it sits on and the face whose center it matches.
 * Color- and frame-independent by construction.
 */
export function pllSignature(cube: FaceletCube): string {
  const ringOf = new Map<number, number>();
  RING_ROWS.forEach(([face], ringIndex) => {
    ringOf.set(centerColor(cube, face), ringIndex);
  });
  let signature = '';
  RING_ROWS.forEach(([, row], ringIndex) => {
    for (const i of row) {
      const target = ringOf.get(cube.facelets[i]);
      if (target === undefined) {
        return; // top color leaked in: not a PLL state
      }
      signature += String((target - ringIndex + 4) % 4);
    }
  });
  return signature.length === 12 ? signature : '';
}

export interface PllMatch {
  caseId: string;
  preAuf: number;
}

export const PERMUTED = 'permuted';

let pllMap: Map<string, PllMatch> | undefined;

/**
 * A live last layer is solvable as U^p + alg + U^q for some case: the map
 * must cover both AUF dimensions (21 x 16 variants cover all 288
 * permutation states). Each variant is the exact inverse of that solving
 * sequence applied to solved. Signatures are rotation-invariant, so no
 * orientation normalization is needed.
 */
function buildMap(): Map<string, PllMatch> {
  const map = new Map<string, PllMatch>();
  for (const c of PLL_CASES) {
    const algMoves = parseAlg(c.moves);
    for (let p = 0; p < 4; p++) {
      for (let q = 0; q < 4; q++) {
        const solving: Move[] = [
          ...(p ? [move('U', p as TurnCount)] : []),
          ...algMoves,
          ...(q ? [move('U', q as TurnCount)] : []),
        ];
        const variant = CFOP_SOLVED.applyMoves(invertMoves(solving));
        const key = pllSignature(variant);
        if (key && !map.has(key)) {
          map.set(key, { caseId: c.id, preAuf: p });
        }
      }
    }
  }
  return map;
}

/** Signature of a solved last layer at any AUF: constant offset rows. */
function isSolvedUpToAuf(signature: string): boolean {
  const first = signature[0];
  return [...signature].every((d) => d === first);
}

/**
 * Recognize the PLL case of a cube with F2L solved and last layer oriented.
 * Returns PERMUTED when only a final AUF remains.
 */
export function recognizePll(cube: FaceletCube): PllMatch | typeof PERMUTED | undefined {
  const signature = pllSignature(cube);
  if (!signature) {
    return undefined;
  }
  if (isSolvedUpToAuf(signature)) {
    return PERMUTED;
  }
  pllMap ??= buildMap();
  return pllMap.get(signature);
}

/** Face order sanity export for tests. */
export const RING_FACES = RING_ROWS.map(([f]) => f);
export { FACES };
