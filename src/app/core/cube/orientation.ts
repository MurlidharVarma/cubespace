import { FaceletCube } from './facelet-cube';
import { parseAlg } from './notation';
import { Move } from './types';

/** All 24 whole-cube orientations expressed as rotation sequences. */
const ROTATION_ALGS = [
  '',
  'y',
  'y2',
  "y'",
  'x',
  'x y',
  'x y2',
  "x y'",
  'x2',
  'x2 y',
  'x2 y2',
  "x2 y'",
  "x'",
  "x' y",
  "x' y2",
  "x' y'",
  'z',
  'z y',
  'z y2',
  "z y'",
  "z'",
  "z' y",
  "z' y2",
  "z' y'",
] as const;

const ROTATIONS: readonly Move[][] = ROTATION_ALGS.map((alg) => parseAlg(alg));

/** Center colors of the standard frame (white top, green front). */
export const WHITE_TOP_CENTERS: readonly number[] = [0, 1, 2, 3, 4, 5];

/**
 * Center colors of the speedcubing CFOP frame: yellow top, white cross on
 * the bottom, green front (reached from standard by z2 — orange ends right).
 */
export const YELLOW_TOP_CENTERS: readonly number[] = [3, 4, 2, 0, 1, 5];

function centersMatch(cube: FaceletCube, target: readonly number[]): boolean {
  const n = cube.size;
  if (n % 2 === 0) {
    return true; // no fixed centers on even cubes
  }
  const mid = Math.floor((n * n) / 2);
  for (let f = 0; f < 6; f++) {
    if (cube.facelets[f * n * n + mid] !== target[f]) {
      return false;
    }
  }
  return true;
}

/**
 * The whole-cube rotation sequence that brings the cube's centers into the
 * given frame, or undefined when none matches (even cubes always match []).
 */
export function findNormalizingRotation(
  cube: FaceletCube,
  target: readonly number[] = WHITE_TOP_CENTERS,
): Move[] | undefined {
  if (centersMatch(cube, target)) {
    return [];
  }
  for (const rotation of ROTATIONS) {
    if (centersMatch(cube.applyMoves(rotation), target)) {
      return [...rotation];
    }
  }
  return undefined;
}

/**
 * Re-orient a cube so its centers land in the given frame (standard
 * white-top by default). Needed because many published algorithms contain
 * x/y/z or wide moves, which would otherwise leave computed case states in
 * a rotated frame. Returns the cube unchanged if no orientation matches.
 */
export function normalizeOrientation(
  cube: FaceletCube,
  target: readonly number[] = WHITE_TOP_CENTERS,
): FaceletCube {
  const rotation = findNormalizingRotation(cube, target);
  return rotation && rotation.length > 0 ? cube.applyMoves(rotation) : cube;
}
