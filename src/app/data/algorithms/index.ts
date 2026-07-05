import { FaceletCube } from '../../core/cube/facelet-cube';
import { algToString, invertMoves, parseAlg } from '../../core/cube/notation';
import { findNormalizingRotation, YELLOW_TOP_CENTERS } from '../../core/cube/orientation';
import { AlgorithmCase } from '../schema';
import { F2L_CASES } from './f2l.data';
import { LBL_CASES } from './lbl.data';
import { OLL_CASES } from './oll.data';
import { PLL_CASES } from './pll.data';

export const ALGORITHM_GROUPS: Record<string, AlgorithmCase[]> = {
  f2l: F2L_CASES,
  oll: OLL_CASES,
  pll: PLL_CASES,
  lbl: LBL_CASES,
};

const byId = new Map<string, AlgorithmCase>();
for (const cases of Object.values(ALGORITHM_GROUPS)) {
  for (const c of cases) {
    byId.set(c.id, c);
  }
}

export function getCase(id: string): AlgorithmCase | undefined {
  return byId.get(id);
}

export function getGroup(slug: string): AlgorithmCase[] | undefined {
  return ALGORITHM_GROUPS[slug];
}

export function groupSlugOf(c: AlgorithmCase): string {
  return c.group.toLowerCase();
}

/**
 * CFOP cases are presented in the speedcubing frame: yellow top, white
 * cross on the bottom, green front. z2 re-frames our white-top solved cube.
 */
export const CFOP_SOLVED = FaceletCube.solved().applyMoves(parseAlg('z2'));

interface PreparedCase {
  state: FaceletCube;
  playAlg: string;
}

const preparedCache = new Map<string, PreparedCase>();

/**
 * The cube state a case represents — computed, not authored: un-apply the
 * case's own algorithm from solved, then normalize the whole-cube
 * orientation back to yellow-top. Diagram, 3D player and recognizers all
 * read this one state, so they can never disagree with the algorithm.
 *
 * When normalization needed a rotation r (algorithms containing y/d/wide
 * moves), the algorithm must be played as r' + moves from the normalized
 * state — that's `playAlg`.
 */
function prepare(c: AlgorithmCase): PreparedCase {
  let prepared = preparedCache.get(c.id);
  if (!prepared) {
    const raw = CFOP_SOLVED.applyMoves(invertMoves(parseAlg(c.moves)));
    const rotation = findNormalizingRotation(raw, YELLOW_TOP_CENTERS) ?? [];
    const state = rotation.length > 0 ? raw.applyMoves(rotation) : raw;
    const playAlg =
      rotation.length > 0
        ? `${algToString(invertMoves(rotation))} ${c.moves}`
        : c.moves;
    prepared = { state, playAlg };
    preparedCache.set(c.id, prepared);
  }
  return prepared;
}

export function caseState(c: AlgorithmCase): FaceletCube {
  return prepare(c).state;
}

/** The algorithm to play from `caseState` (includes any re-framing rotation). */
export function casePlayAlg(c: AlgorithmCase): string {
  return prepare(c).playAlg;
}

