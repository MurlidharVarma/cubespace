import { F2L_CASES } from '../../../data/algorithms/f2l.data';
import { caseState } from '../../../data/algorithms';
import { FaceletCube } from '../facelet-cube';
import { Face } from '../types';
import { centerColor, findCorner, findEdge, move, stickerFace } from '../solvers/solver-utils';

/**
 * F2L signature of the FR-slot pair, relative to current centers:
 * corner slot + face its cross-color sticker shows on, edge slot + face its
 * F-color sticker shows on. Signatures are precomputed from the 41 case
 * states, so recognition can never disagree with the algorithm data.
 */
export function f2lSignature(cube: FaceletCube): string | undefined {
  const cross = centerColor(cube, 'D');
  const front = centerColor(cube, 'F');
  const right = centerColor(cube, 'R');
  let corner, edge;
  try {
    corner = findCorner(cube, cross, front, right);
    edge = findEdge(cube, front, right);
  } catch {
    return undefined;
  }
  const cornerFace: Face = stickerFace(corner, cross);
  const edgeFace: Face = stickerFace(edge, front);
  return `${corner.slot}:${cornerFace}:${edge.slot}:${edgeFace}`;
}

export interface F2lMatch {
  caseId: string;
  preAuf: number;
}

let f2lMap: Map<string, F2lMatch> | undefined;

function buildMap(): Map<string, F2lMatch> {
  const map = new Map<string, F2lMatch>();
  for (const c of F2L_CASES) {
    let state = caseState(c);
    for (let spin = 0; spin < 4; spin++) {
      const key = f2lSignature(state);
      if (key && !map.has(key)) {
        map.set(key, { caseId: c.id, preAuf: (4 - spin) % 4 });
      }
      state = state.apply(move('U'));
    }
  }
  return map;
}

export const PAIR_SOLVED = 'solved';

/**
 * Recognize the FR-pair case. Returns PAIR_SOLVED when the pair is already
 * home, undefined when the pair is in a state outside the 41 cases (e.g.
 * trapped in another slot — callers extract first).
 */
export function recognizeF2l(cube: FaceletCube): F2lMatch | typeof PAIR_SOLVED | undefined {
  const cross = centerColor(cube, 'D');
  const front = centerColor(cube, 'F');
  const right = centerColor(cube, 'R');
  const corner = findCorner(cube, cross, front, right);
  const edge = findEdge(cube, front, right);
  if (
    corner.slot === 'DFR' &&
    stickerFace(corner, cross) === 'D' &&
    edge.slot === 'FR' &&
    stickerFace(edge, front) === 'F'
  ) {
    return PAIR_SOLVED;
  }
  const signature = f2lSignature(cube);
  if (!signature) {
    return undefined;
  }
  f2lMap ??= buildMap();
  return f2lMap.get(signature);
}
