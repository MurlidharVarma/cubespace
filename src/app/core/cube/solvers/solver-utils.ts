import { CORNER_FACELETS, EDGE_FACELETS } from '../cubie-cube';
import { FaceletCube } from '../facelet-cube';
import { parseAlg } from '../notation';
import { Face, FACES, Move, TurnCount } from '../types';

export const EDGE_SLOTS = [
  'UR',
  'UF',
  'UL',
  'UB',
  'DR',
  'DF',
  'DL',
  'DB',
  'FR',
  'FL',
  'BL',
  'BR',
] as const;
export type EdgeSlot = (typeof EDGE_SLOTS)[number];

export const CORNER_SLOTS = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'] as const;
export type CornerSlot = (typeof CORNER_SLOTS)[number];

export function centerColor(cube: FaceletCube, face: Face): number {
  return cube.facelets[FACES.indexOf(face) * 9 + 4];
}

export function faceOfFacelet(index: number): Face {
  return FACES[Math.floor(index / 9)];
}

export interface EdgeLocation {
  slot: EdgeSlot;
  slotIndex: number;
  /** Facelet indices of the two stickers, [first, second] per EDGE_FACELETS. */
  facelets: readonly [number, number];
  colors: readonly [number, number];
}

export interface CornerLocation {
  slot: CornerSlot;
  slotIndex: number;
  facelets: readonly [number, number, number];
  colors: readonly [number, number, number];
}

export function findEdge(cube: FaceletCube, a: number, b: number): EdgeLocation {
  for (let s = 0; s < 12; s++) {
    const [i, j] = EDGE_FACELETS[s];
    const c0 = cube.facelets[i];
    const c1 = cube.facelets[j];
    if ((c0 === a && c1 === b) || (c0 === b && c1 === a)) {
      return {
        slot: EDGE_SLOTS[s],
        slotIndex: s,
        facelets: [i, j],
        colors: [c0, c1],
      };
    }
  }
  throw new Error(`Edge ${a}/${b} not found`);
}

export function findCorner(cube: FaceletCube, a: number, b: number, c: number): CornerLocation {
  const want = [a, b, c].sort().join(',');
  for (let s = 0; s < 8; s++) {
    const idx = CORNER_FACELETS[s];
    const colors: [number, number, number] = [
      cube.facelets[idx[0]],
      cube.facelets[idx[1]],
      cube.facelets[idx[2]],
    ];
    if ([...colors].sort().join(',') === want) {
      return { slot: CORNER_SLOTS[s], slotIndex: s, facelets: idx, colors };
    }
  }
  throw new Error(`Corner ${a}/${b}/${c} not found`);
}

/** The face a given sticker of an edge/corner location currently shows on. */
export function stickerFace(location: { facelets: readonly number[]; colors: readonly number[] }, color: number): Face {
  const k = location.colors.indexOf(color);
  return faceOfFacelet(location.facelets[k]);
}

export function move(base: Move['base'], turns: TurnCount = 1): Move {
  return { base, turns, wide: false };
}

export const ALL_FACE_MOVES: Move[] = (['U', 'R', 'F', 'D', 'L', 'B'] as const).flatMap((f) =>
  ([1, 2, 3] as const).map((t) => move(f, t)),
);

const algCache = new Map<string, Move[]>();

/** Cached parse for solver trigger algorithms. */
export function alg(s: string): Move[] {
  let parsed = algCache.get(s);
  if (!parsed) {
    parsed = parseAlg(s);
    algCache.set(s, parsed);
  }
  return parsed;
}
