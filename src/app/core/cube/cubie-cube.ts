import { FaceletCube } from './facelet-cube';
import { ColorIndex } from './types';

/**
 * 3x3-only cubie-level model: corner/edge permutations and orientations.
 * Used by the stage solvers and for validating scanned cube states.
 *
 * Corner order:  URF UFL ULB UBR DFR DLF DBL DRB
 * Edge order:    UR UF UL UB DR DF DL DB FR FL BL BR
 * (standard Kociemba ordering)
 */

// Facelet indices per face: U=0..8, R=9..17, F=18..26, D=27..35, L=36..44, B=45..53.
const U = (n: number) => n - 1;
const R = (n: number) => 9 + n - 1;
const F = (n: number) => 18 + n - 1;
const D = (n: number) => 27 + n - 1;
const L = (n: number) => 36 + n - 1;
const B = (n: number) => 45 + n - 1;

/** Facelet positions of each corner slot, orientation 0 facelet first (U/D sticker). */
export const CORNER_FACELETS: readonly (readonly [number, number, number])[] = [
  [U(9), R(1), F(3)], // URF
  [U(7), F(1), L(3)], // UFL
  [U(1), L(1), B(3)], // ULB
  [U(3), B(1), R(3)], // UBR
  [D(3), F(9), R(7)], // DFR
  [D(1), L(9), F(7)], // DLF
  [D(7), B(9), L(7)], // DBL
  [D(9), R(9), B(7)], // DRB
];

/** Home colors of each corner piece (as ColorIndex: U=0 R=1 F=2 D=3 L=4 B=5). */
const CORNER_COLORS: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [0, 2, 4],
  [0, 4, 5],
  [0, 5, 1],
  [3, 2, 1],
  [3, 4, 2],
  [3, 5, 4],
  [3, 1, 5],
];

export const EDGE_FACELETS: readonly (readonly [number, number])[] = [
  [U(6), R(2)], // UR
  [U(8), F(2)], // UF
  [U(4), L(2)], // UL
  [U(2), B(2)], // UB
  [D(6), R(8)], // DR
  [D(2), F(8)], // DF
  [D(4), L(8)], // DL
  [D(8), B(8)], // DB
  [F(6), R(4)], // FR
  [F(4), L(6)], // FL
  [B(6), L(4)], // BL
  [B(4), R(6)], // BR
];

const EDGE_COLORS: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, 2],
  [0, 4],
  [0, 5],
  [3, 1],
  [3, 2],
  [3, 4],
  [3, 5],
  [2, 1],
  [2, 4],
  [5, 4],
  [5, 1],
];

export const CORNER_NAMES = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'] as const;
export const EDGE_NAMES = [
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

export interface CubeValidation {
  ok: boolean;
  reason?: string;
}

export class CubieCube {
  constructor(
    /** cp[slot] = piece occupying that corner slot. */
    readonly cp: number[],
    /** co[slot] = twist of the piece in that slot (0..2). */
    readonly co: number[],
    readonly ep: number[],
    readonly eo: number[],
  ) {}

  static solved(): CubieCube {
    return new CubieCube(
      [0, 1, 2, 3, 4, 5, 6, 7],
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    );
  }

  /** Throws if the facelet cube does not describe identifiable pieces. */
  static fromFacelet(cube: FaceletCube): CubieCube {
    if (cube.size !== 3) {
      throw new Error('CubieCube requires a 3x3 cube');
    }
    const f = cube.facelets;

    const cp = new Array<number>(8).fill(-1);
    const co = new Array<number>(8).fill(-1);
    for (let slot = 0; slot < 8; slot++) {
      const facelets = CORNER_FACELETS[slot];
      let ori = -1;
      for (let o = 0; o < 3; o++) {
        if (f[facelets[o]] === 0 || f[facelets[o]] === 3) {
          ori = o;
          break;
        }
      }
      if (ori < 0) {
        throw new Error(`Corner ${CORNER_NAMES[slot]} has no U/D sticker`);
      }
      const colors = [f[facelets[ori]], f[facelets[(ori + 1) % 3]], f[facelets[(ori + 2) % 3]]];
      const piece = CORNER_COLORS.findIndex(
        (c) => c[0] === colors[0] && c[1] === colors[1] && c[2] === colors[2],
      );
      if (piece < 0) {
        throw new Error(`Corner ${CORNER_NAMES[slot]} has invalid colors`);
      }
      cp[slot] = piece;
      co[slot] = ori;
    }

    const ep = new Array<number>(12).fill(-1);
    const eo = new Array<number>(12).fill(-1);
    for (let slot = 0; slot < 12; slot++) {
      const [a, b] = EDGE_FACELETS[slot];
      const piece = EDGE_COLORS.findIndex((c) => c[0] === f[a] && c[1] === f[b]);
      if (piece >= 0) {
        ep[slot] = piece;
        eo[slot] = 0;
        continue;
      }
      const flipped = EDGE_COLORS.findIndex((c) => c[0] === f[b] && c[1] === f[a]);
      if (flipped < 0) {
        throw new Error(`Edge ${EDGE_NAMES[slot]} has invalid colors`);
      }
      ep[slot] = flipped;
      eo[slot] = 1;
    }

    if (new Set(cp).size !== 8 || new Set(ep).size !== 12) {
      throw new Error('Duplicate pieces detected');
    }
    return new CubieCube(cp, co, ep, eo);
  }

  toFacelet(): FaceletCube {
    const f = new Uint8Array(54);
    for (let face = 0; face < 6; face++) {
      f.fill(face, face * 9, face * 9 + 9);
    }
    for (let slot = 0; slot < 8; slot++) {
      const piece = this.cp[slot];
      const ori = this.co[slot];
      for (let k = 0; k < 3; k++) {
        f[CORNER_FACELETS[slot][(k + ori) % 3]] = CORNER_COLORS[piece][k];
      }
    }
    for (let slot = 0; slot < 12; slot++) {
      const piece = this.ep[slot];
      const ori = this.eo[slot];
      f[EDGE_FACELETS[slot][ori]] = EDGE_COLORS[piece][0];
      f[EDGE_FACELETS[slot][1 - ori]] = EDGE_COLORS[piece][1];
    }
    return FaceletCube.fromFacelets(f);
  }

  isSolved(): boolean {
    return (
      this.cp.every((p, i) => p === i) &&
      this.ep.every((p, i) => p === i) &&
      this.co.every((o) => o === 0) &&
      this.eo.every((o) => o === 0)
    );
  }
}

function permutationParity(perm: readonly number[]): 0 | 1 {
  let inversions = 0;
  for (let i = 0; i < perm.length; i++) {
    for (let j = i + 1; j < perm.length; j++) {
      if (perm[i] > perm[j]) {
        inversions++;
      }
    }
  }
  return (inversions % 2) as 0 | 1;
}

/**
 * Full solvability check for a (possibly scanned) 3x3 facelet cube:
 * color counts, distinct centers, identifiable pieces, twist/flip sums and
 * permutation parity. This is the scan sanity gate.
 */
export function validateCube(cube: FaceletCube): CubeValidation {
  if (cube.size !== 3) {
    return { ok: false, reason: 'Only 3x3 validation is supported' };
  }

  const counts = new Array<number>(6).fill(0);
  for (const c of cube.facelets) {
    counts[c]++;
  }
  if (counts.some((c) => c !== 9)) {
    return { ok: false, reason: 'Each color must appear exactly 9 times' };
  }

  const centers = [4, 13, 22, 31, 40, 49].map((i) => cube.facelets[i]);
  if (new Set(centers).size !== 6) {
    return { ok: false, reason: 'Centers must all be different colors' };
  }
  if (centers.some((c, i) => c !== (i as ColorIndex))) {
    return { ok: false, reason: 'Cube must be oriented with standard centers (U white … )' };
  }

  let cubie: CubieCube;
  try {
    cubie = CubieCube.fromFacelet(cube);
  } catch (e) {
    return { ok: false, reason: (e as Error).message };
  }

  if (cubie.co.reduce((a, b) => a + b, 0) % 3 !== 0) {
    return { ok: false, reason: 'A corner is twisted' };
  }
  if (cubie.eo.reduce((a, b) => a + b, 0) % 2 !== 0) {
    return { ok: false, reason: 'An edge is flipped' };
  }
  if (permutationParity(cubie.cp) !== permutationParity(cubie.ep)) {
    return { ok: false, reason: 'Two pieces are swapped (parity error)' };
  }
  return { ok: true };
}
