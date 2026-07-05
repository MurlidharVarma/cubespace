import { getCase, casePlayAlg } from '../../../data/algorithms';
import { FaceletCube } from '../facelet-cube';
import { PAIR_SOLVED, recognizeF2l } from '../recognition/f2l-recognizer';
import { ORIENTED, recognizeOll } from '../recognition/oll-recognizer';
import { PERMUTED, recognizePll } from '../recognition/pll-recognizer';
import { Face, TurnCount } from '../types';
import { solveCross } from './cross-search';
import { SolveError, SolvePlan, SolveStage, WorkingCube } from './solve-plan';
import { alg, centerColor, findCorner, findEdge, move, stickerFace } from './solver-utils';

function sideFaceOfCenter(cube: FaceletCube, color: number): Face {
  for (const f of ['R', 'F', 'L', 'B'] as Face[]) {
    if (centerColor(cube, f) === color) {
      return f;
    }
  }
  throw new Error('not a side center color');
}

function ySpinToPair(w: WorkingCube, a: number, b: number): void {
  for (let k = 0; k < 4; k++) {
    const f = centerColor(w.cube, 'F');
    const r = centerColor(w.cube, 'R');
    if ((f === a && r === b) || (f === b && r === a)) {
      return;
    }
    w.apply([move('y')]);
  }
  throw new SolveError('pair faces not found', 'f2l');
}

interface PairInfo {
  a: number;
  b: number;
  solved: boolean;
  cornerInU: boolean;
  edgeInU: boolean;
}

function pairInfos(cube: FaceletCube): PairInfo[] {
  const cross = centerColor(cube, 'D');
  const ring: Face[] = ['F', 'R', 'B', 'L'];
  return ring.map((f, i) => {
    const a = centerColor(cube, f);
    const b = centerColor(cube, ring[(i + 1) % 4]);
    const corner = findCorner(cube, cross, a, b);
    const edge = findEdge(cube, a, b);
    const fa = sideFaceOfCenter(cube, a);
    const fb = sideFaceOfCenter(cube, b);
    const solved =
      stickerFace(corner, cross) === 'D' &&
      stickerFace(corner, a) === fa &&
      stickerFace(corner, b) === fb &&
      edge.slotIndex >= 8 &&
      stickerFace(edge, a) === fa &&
      stickerFace(edge, b) === fb;
    return {
      a,
      b,
      solved,
      cornerInU: corner.slotIndex <= 3,
      edgeInU: edge.slotIndex <= 3,
    };
  });
}

function solveOnePair(w: WorkingCube, a: number, b: number): string {
  const cross = () => centerColor(w.cube, 'D');
  const trace: string[] = [];
  ySpinToPair(w, a, b);

  for (let guard = 0; guard < 8; guard++) {
    ySpinToPair(w, a, b);
    const corner = findCorner(w.cube, cross(), a, b);
    const edge = findEdge(w.cube, a, b);
    trace.push(`corner@${corner.slot} edge@${edge.slot}`);

    // Extract pieces trapped in foreign slots. Careful: the extraction
    // triggers also touch the top layer (R U R' stuffs the UR edge into BR;
    // R U' R' stuffs the URF corner into DFR) — spin U first so our own
    // partner piece is never the one that gets buried.
    if (corner.slotIndex >= 4 && corner.slot !== 'DFR') {
      const faces = corner.slot.replace('D', '').split('') as Face[];
      ySpinToPair(w, centerColor(w.cube, faces[0]), centerColor(w.cube, faces[1]));
      // R U R' buries the UR edge into BR and carries a UB edge into the
      // vacated slot — park our edge at UF/UL first.
      for (let s = 0; s < 4; s++) {
        const eSlot = findEdge(w.cube, a, b).slot;
        if (eSlot !== 'UR' && eSlot !== 'UB') {
          break;
        }
        w.apply([move('U')]);
      }
      w.apply(alg("R U R'"));
      continue;
    }
    if (edge.slotIndex >= 8 && edge.slot !== 'FR') {
      const faces = edge.slot.split('') as Face[];
      ySpinToPair(w, centerColor(w.cube, faces[0]), centerColor(w.cube, faces[1]));
      // R U' R' buries the URF corner into DFR and carries a UFL corner in
      // as well — park our corner at ULB/UBR first.
      for (let s = 0; s < 4; s++) {
        const cSlot = findCorner(w.cube, cross(), a, b).slot;
        if (cSlot !== 'URF' && cSlot !== 'UFL') {
          break;
        }
        w.apply([move('U')]);
      }
      w.apply(alg("R U' R'"));
      continue;
    }

    const match = recognizeF2l(w.cube);
    if (match === PAIR_SOLVED) {
      return 'solved';
    }
    if (match === undefined) {
      throw new SolveError(`unrecognized F2L state for pair ${a}/${b}`, 'f2l');
    }
    if (match.preAuf) {
      w.apply([move('U', match.preAuf as TurnCount)]);
    }
    const c = getCase(match.caseId);
    if (!c) {
      throw new SolveError(`unknown case ${match.caseId}`, 'f2l');
    }
    w.apply(alg(casePlayAlg(c)));
    if (recognizeF2l(w.cube) !== PAIR_SOLVED) {
      throw new SolveError(`case ${match.caseId} did not solve pair`, 'f2l');
    }
    return match.caseId;
  }
  throw new SolveError(`pair did not converge: ${trace.join(' | ')}`, 'f2l');
}

/** Solve with CFOP. Input frame: cross color on D (yellow-top for white cross). */
export function solveCfop(start: FaceletCube): SolvePlan {
  const w = new WorkingCube(start);
  const stages: SolveStage[] = [];

  // ---- Cross ----
  {
    const s = w.beginStage();
    const result = solveCross(w.cube);
    if (!result) {
      throw new SolveError('cross search failed', 'cross');
    }
    w.apply(result.moves);
    const stage = w.endStage(
      'cross',
      'Cross',
      `An efficient ${result.moves.length}-move cross found by search.`,
      s,
    );
    if (stage.moves.length) {
      stages.push(stage);
    }
  }

  // ---- F2L x4 ----
  for (let i = 1; i <= 4; i++) {
    const infos = pairInfos(w.cube).filter((p) => !p.solved);
    if (infos.length === 0) {
      break;
    }
    // Prefer pairs with both pieces already in the top layer.
    const pick =
      infos.find((p) => p.cornerInU && p.edgeInU) ??
      infos.find((p) => p.cornerInU || p.edgeInU) ??
      infos[0];
    const s = w.beginStage();
    const caseId = solveOnePair(w, pick.a, pick.b);
    const c = caseId === 'solved' ? undefined : getCase(caseId);
    const stage = w.endStage(
      `f2l-${i}`,
      `F2L pair ${i}`,
      c
        ? `Pair up the corner and edge, then insert — this is case ${c.name}.`
        : 'This pair was already in place.',
      s,
      c?.id,
    );
    if (stage.moves.length) {
      stages.push(stage);
    }
  }

  // ---- OLL ----
  {
    const s = w.beginStage();
    const match = recognizeOll(w.cube);
    if (match === undefined) {
      throw new SolveError('unrecognized OLL state', 'oll');
    }
    if (match !== ORIENTED) {
      if (match.preAuf) {
        w.apply([move('U', match.preAuf as TurnCount)]);
      }
      const c = getCase(match.caseId);
      if (!c) {
        throw new SolveError(`unknown case ${match.caseId}`, 'oll');
      }
      w.apply(alg(casePlayAlg(c)));
      if (recognizeOll(w.cube) !== ORIENTED) {
        throw new SolveError(`case ${match.caseId} did not orient`, 'oll');
      }
      const stage = w.endStage(
        'oll',
        `OLL — ${c.name}`,
        `Orient the last layer with ${c.name}: ${c.recognition ?? ''}`,
        s,
        c.id,
      );
      stages.push(stage);
    }
  }

  // ---- PLL ----
  {
    const s = w.beginStage();
    const match = recognizePll(w.cube);
    if (match === undefined) {
      throw new SolveError('unrecognized PLL state', 'pll');
    }
    if (match !== PERMUTED) {
      if (match.preAuf) {
        w.apply([move('U', match.preAuf as TurnCount)]);
      }
      const c = getCase(match.caseId);
      if (!c) {
        throw new SolveError(`unknown case ${match.caseId}`, 'pll');
      }
      w.apply(alg(casePlayAlg(c)));
      const stage = w.endStage(
        'pll',
        `PLL — ${c.name}`,
        `Permute the last layer with ${c.name}: ${c.recognition ?? ''}`,
        s,
        c.id,
      );
      stages.push(stage);
    }
  }

  // ---- Final AUF ----
  {
    const s = w.beginStage();
    for (let k = 0; k < 4 && !w.cube.isSolved(); k++) {
      w.apply([move('U')]);
    }
    if (!w.cube.isSolved()) {
      throw new SolveError('cube not solved after PLL', 'auf');
    }
    const stage = w.endStage('auf', 'Final turn', 'Line the top layer up — done!', s);
    if (stage.moves.length) {
      stages.push(stage);
    }
  }

  return { method: 'cfop', start, stages };
}
