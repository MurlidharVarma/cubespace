import { FaceletCube } from '../facelet-cube';
import { Face, TurnCount } from '../types';
import { solveCross } from './cross-search';
import { SolveError, SolvePlan, SolveStage, WorkingCube } from './solve-plan';
import {
  alg,
  centerColor,
  EDGE_SLOTS,
  findCorner,
  findEdge,
  move,
  stickerFace,
} from './solver-utils';

/** Side faces in U-spin ring order (U moves UF -> UL -> UB -> UR -> UF). */
const SIDES: Face[] = ['R', 'F', 'L', 'B'];

function sideFaceOfCenter(cube: FaceletCube, color: number): Face {
  for (const f of SIDES) {
    if (centerColor(cube, f) === color) {
      return f;
    }
  }
  throw new Error('color is not a side center');
}

/**
 * Solve the cross on the D face with the exact IDDFS cross search (depth
 * <= 8 is mathematically sufficient). The daisy remains a human teaching
 * device in the lessons; an automated plan is better served by a short,
 * provably correct cross.
 */
export function solveCrossStage(w: WorkingCube): void {
  const result = solveCross(w.cube);
  if (!result) {
    throw new SolveError('cross search failed', 'white-cross');
  }
  w.apply(result.moves);
}

/** Rotate the whole cube with y until faces F,R have the given center colors. */
function ySpinToPair(w: WorkingCube, a: number, b: number): void {
  for (let k = 0; k < 4; k++) {
    const f = centerColor(w.cube, 'F');
    const r = centerColor(w.cube, 'R');
    if ((f === a && r === b) || (f === b && r === a)) {
      return;
    }
    w.apply([move('y')]);
  }
  throw new SolveError('pair faces not found', 'rotate');
}

/** Adjacent side-center color pairs, in current-frame ring order. */
function sidePairs(cube: FaceletCube): [number, number][] {
  const ring: Face[] = ['F', 'R', 'B', 'L'];
  return ring.map((f, i) => [
    centerColor(cube, f),
    centerColor(cube, ring[(i + 1) % 4]),
  ]);
}

function firstLayerCorners(w: WorkingCube): void {
  const stage = 'first-layer';
  const trace: string[] = [];
  for (let guard = 0; guard < 20; guard++) {
    const cross = centerColor(w.cube, 'D');
    const pending = sidePairs(w.cube)
      .map(([a, b]) => ({ a, b, c: findCorner(w.cube, cross, a, b) }))
      .filter(({ a, b, c }) => {
        const solved =
          stickerFace(c, cross) === 'D' &&
          stickerFace(c, a) === sideFaceOfCenter(w.cube, a) &&
          stickerFace(c, b) === sideFaceOfCenter(w.cube, b);
        return !solved;
      });
    if (pending.length === 0) {
      return;
    }
    // Prefer corners already in the top layer — fewer extractions.
    const { a, b, c } = pending.find((p) => p.c.slotIndex <= 3) ?? pending[0];
    trace.push(`${a}/${b}@${c.slot}#${pending.length}`);

    if (c.slotIndex >= 4) {
      // Trapped in a bottom slot — bring that slot to the front-right and pop
      // it out. The pop (R U R') buries whatever corner sits at URF, so spin
      // U until a non-white corner takes that hit (at most 3 of the 4 white
      // corners can be in the top layer while one is trapped).
      const slotFaces = c.slot.replace('D', '').split('') as Face[]; // e.g. 'DLF' -> L,F
      ySpinToPair(w, centerColor(w.cube, slotFaces[0]), centerColor(w.cube, slotFaces[1]));
      for (let s = 0; s < 4; s++) {
        const urfColors = [8, 9, 20].map((i) => w.cube.facelets[i]);
        if (!urfColors.includes(cross)) {
          break;
        }
        w.apply([move('U')]);
      }
      w.apply(alg("R U R'"));
      continue;
    }

    // Corner in U: bring target slot to front-right, corner above it, insert.
    ySpinToPair(w, a, b);
    for (let spins = 0; spins < 4; spins++) {
      const now = findCorner(w.cube, centerColor(w.cube, 'D'), a, b);
      if (now.slot === 'URF') {
        break;
      }
      w.apply([move('U')]);
    }
    // Orientation-specific inserts, derived by permutation search: each one
    // provably leaves every other first-layer position untouched. (The
    // classic R' D' R D repetition secretly swaps the two back-bottom
    // corners on odd repetition counts — unusable for an automated solver.)
    const cornerNow = findCorner(w.cube, cross, a, b);
    const crossAt = cornerNow.facelets[cornerNow.colors.indexOf(cross)];
    const insert = { 8: "R F R2 F' R'", 9: "R U R'", 20: "F' U' F" }[crossAt];
    if (!insert) {
      throw new SolveError('corner not above its slot', stage);
    }
    w.apply(alg(insert));
    const seatedNow = findCorner(w.cube, cross, a, b);
    if (seatedNow.slot !== 'DFR' || stickerFace(seatedNow, cross) !== 'D') {
      throw new SolveError('corner would not seat', stage);
    }
  }
  throw new SolveError(`first layer did not converge: ${trace.join(' | ')}`, stage);
}

function secondLayer(w: WorkingCube): void {
  const stage = 'second-layer';
  const RIGHT = "U R U' R' U' F' U F";
  const LEFT = "U' L' U L U F U' F'";

  for (let guard = 0; guard < 16; guard++) {
    const top = centerColor(w.cube, 'U');
    const pending = sidePairs(w.cube)
      .filter(([a, b]) => a !== top && b !== top)
      .map(([a, b]) => ({ a, b, e: findEdge(w.cube, a, b) }))
      .filter(({ a, e }) => {
        const solved =
          e.slotIndex >= 8 && stickerFace(e, a) === sideFaceOfCenter(w.cube, a);
        return !solved;
      });
    if (pending.length === 0) {
      return;
    }
    // Prefer edges already in the U layer.
    const target = pending.find(({ e }) => e.slotIndex <= 3) ?? pending[0];
    const { a, b, e } = target;

    if (e.slotIndex >= 8) {
      // Stuck in a slot: eject it by inserting from above.
      const slotFaces = e.slot.split('') as Face[];
      ySpinToPair(w, centerColor(w.cube, slotFaces[0]), centerColor(w.cube, slotFaces[1]));
      w.apply(alg(RIGHT));
      continue;
    }

    ySpinToPair(w, a, b);
    const frontColor = centerColor(w.cube, 'F');
    const sideColor = e.colors[stickerFace(e, e.colors[0]) === 'U' ? 1 : 0];
    if (sideColor !== frontColor) {
      // The edge aligns on the other face of the slot: work mirrored via y.
      w.apply([move('y')]);
    }
    // Align the edge at UF with its side sticker matching the front center.
    let aligned = false;
    for (let spins = 0; spins < 4; spins++) {
      const now = findEdge(w.cube, a, b);
      const side = now.colors[stickerFace(now, now.colors[0]) === 'U' ? 1 : 0];
      if (now.slot === 'UF' && side === centerColor(w.cube, 'F')) {
        aligned = true;
        break;
      }
      w.apply([move('U')]);
    }
    if (!aligned) {
      throw new SolveError('middle edge would not align', stage);
    }
    const insert = sideColor !== frontColor ? LEFT : RIGHT;
    // After a possible y, the matching insert direction flips with the frame:
    // aligned at UF going right targets FR; the mirrored path targets FL.
    w.apply(alg(insert));
  }
  throw new SolveError('second layer did not converge', stage);
}

function yellowCross(w: WorkingCube): void {
  const stage = 'yellow-cross';
  const CROSS_ALG = "F R U R' U' F'";
  const edgeUp = (cube: FaceletCube, idx: number) => cube.facelets[idx] === cube.facelets[4];
  // U-face edge sticker indices: UB=1, UL=3, UR=5, UF=7.
  const pattern = (cube: FaceletCube) => [1, 3, 5, 7].filter((i) => edgeUp(cube, i));

  for (let guard = 0; guard < 5; guard++) {
    const up = pattern(w.cube);
    if (up.length === 4) {
      return;
    }
    if (up.length === 2) {
      const want = (cube: FaceletCube) => {
        const p = pattern(cube);
        const set = new Set(p);
        // L-shape at back-left (UB & UL) or line horizontal (UL & UR).
        return (set.has(1) && set.has(3)) || (set.has(3) && set.has(5));
      };
      for (let spins = 0; spins < 4 && !want(w.cube); spins++) {
        w.apply([move('U')]);
      }
    }
    w.apply(alg(CROSS_ALG));
  }
  throw new SolveError('yellow cross did not converge', stage);
}

function matchYellowEdges(w: WorkingCube): void {
  const stage = 'match-edges';
  const SUNE = "R U R' U R U2 R'";
  const alignedSlots = (cube: FaceletCube): number[] =>
    [0, 1, 2, 3].filter((slot) => {
      const [uIdx, sideIdx] = [
        [5, 10],
        [7, 19],
        [3, 37],
        [1, 46],
      ][slot]; // UR,UF,UL,UB -> side sticker facelet (R2,F2,L2,B2)
      void uIdx;
      const face = EDGE_SLOTS[slot].slice(1) as Face;
      return cube.facelets[sideIdx] === centerColor(cube, face);
    });

  for (let guard = 0; guard < 8; guard++) {
    // Best AUF first.
    let bestK = 0;
    let bestCount = -1;
    for (let k = 0; k < 4; k++) {
      const spun = k === 0 ? w.cube : w.cube.apply(move('U', k as TurnCount));
      const count = alignedSlots(spun).length;
      if (count > bestCount) {
        bestCount = count;
        bestK = k;
      }
    }
    if (bestK) {
      w.apply([move('U', bestK as TurnCount)]);
    }
    if (bestCount === 4) {
      return;
    }
    if (bestCount >= 2) {
      // Hold matched edges at back and right when possible.
      for (let spins = 0; spins < 4; spins++) {
        const set = new Set(alignedSlots(w.cube));
        if (set.has(0) && set.has(3)) {
          break;
        }
        w.apply([move('y')]);
      }
    }
    w.apply(alg(SUNE));
  }
  throw new SolveError('edges did not match', stage);
}

function cornerPositioned(cube: FaceletCube, slotIndex: number): boolean {
  const cross = centerColor(cube, 'U');
  void cross;
  const slotFaceSets: Face[][] = [
    ['U', 'R', 'F'],
    ['U', 'F', 'L'],
    ['U', 'L', 'B'],
    ['U', 'B', 'R'],
  ];
  const faces = slotFaceSets[slotIndex];
  const want = faces.map((f) => centerColor(cube, f)).sort().join(',');
  const corner = [
    [8, 9, 20],
    [6, 18, 38],
    [0, 36, 47],
    [2, 45, 11],
  ][slotIndex]
    .map((i) => cube.facelets[i])
    .sort()
    .join(',');
  return corner === want;
}

function placeYellowCorners(w: WorkingCube): void {
  const stage = 'place-corners';
  const SHUFFLE = "U R U' L' U R' U' L";
  for (let guard = 0; guard < 6; guard++) {
    const positioned = [0, 1, 2, 3].filter((s) => cornerPositioned(w.cube, s));
    if (positioned.length === 4) {
      return;
    }
    if (positioned.length > 0 && !positioned.includes(0)) {
      // Bring a positioned corner to the front-right (URF) with y spins.
      for (let spins = 0; spins < 4 && !cornerPositioned(w.cube, 0); spins++) {
        w.apply([move('y')]);
      }
    }
    w.apply(alg(SHUFFLE));
  }
  throw new SolveError('corners did not place', stage);
}

function twistYellowCorners(w: WorkingCube): void {
  const stage = 'twist-corners';
  const BUMP2 = "R' D' R D R' D' R D";
  const misoriented = (cube: FaceletCube): boolean =>
    [8, 6, 0, 2].some((i) => cube.facelets[i] !== cube.facelets[4]);

  for (let guard = 0; guard < 10 && misoriented(w.cube); guard++) {
    let twists = 0;
    while (w.cube.facelets[8] !== w.cube.facelets[4] && twists < 3) {
      w.apply(alg(BUMP2));
      twists++;
    }
    if (w.cube.facelets[8] !== w.cube.facelets[4]) {
      throw new SolveError('corner would not twist', stage);
    }
    if (misoriented(w.cube)) {
      w.apply([move('U')]);
    }
  }

  // Final AUF.
  for (let k = 0; k < 4; k++) {
    if (w.cube.isSolved()) {
      return;
    }
    w.apply([move('U')]);
  }
  if (!w.cube.isSolved()) {
    throw new SolveError('final layer incorrect', stage);
  }
}

/** Solve with the beginner layer-by-layer method. Input frame: cross color on D. */
export function solveLbl(start: FaceletCube): SolvePlan {
  const w = new WorkingCube(start);
  const stages: SolveStage[] = [];

  const run = (
    id: string,
    label: string,
    explanation: string,
    fn: () => void,
    caseRef?: string,
  ) => {
    const s = w.beginStage();
    fn();
    const stage = w.endStage(id, label, explanation, s, caseRef);
    if (stage.moves.length > 0) {
      stages.push(stage);
    }
  };

  run(
    'white-cross',
    'White cross',
    'Four white edges around the white center, each matching its side color.',
    () => solveCrossStage(w),
  );
  run(
    'first-layer',
    'White corners',
    'Place each white corner above its home, then bump it in with R′ D′ R D.',
    () => firstLayerCorners(w),
    'lbl-corner-bumper',
  );
  run(
    'second-layer',
    'Middle layer',
    'Send each middle edge left or right into its slot.',
    () => secondLayer(w),
    'lbl-middle-right',
  );
  run(
    'yellow-cross',
    'Yellow cross',
    'Repeat F R U R′ U′ F′ until the yellow cross appears.',
    () => yellowCross(w),
    'lbl-yellow-cross',
  );
  run(
    'match-edges',
    'Match the edges',
    'Use Sune to cycle the cross edges until they match their centers.',
    () => matchYellowEdges(w),
    'lbl-sune',
  );
  run(
    'place-corners',
    'Place the corners',
    'Cycle corners with the corner shuffle until each sits in its spot.',
    () => placeYellowCorners(w),
    'lbl-corner-shuffle',
  );
  run(
    'twist-corners',
    'Twist the corners',
    'Bump each corner until yellow faces up — the cube snaps back solved.',
    () => twistYellowCorners(w),
    'lbl-final-twist',
  );

  return { method: 'lbl', start, stages };
}
