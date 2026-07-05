/** Face names double as color names: a sticker's color is its home face. */
export const FACES = ['U', 'R', 'F', 'D', 'L', 'B'] as const;
export type Face = (typeof FACES)[number];

/** Color of a sticker, stored as the index of its home face in FACES. */
export type ColorIndex = 0 | 1 | 2 | 3 | 4 | 5;

export type Axis = 'x' | 'y' | 'z';

/** Slice moves follow L/D/F directions respectively (standard notation). */
export type SliceMove = 'M' | 'E' | 'S';
/** Whole-cube rotations follow R/U/F directions respectively. */
export type RotationMove = 'x' | 'y' | 'z';
export type MoveBase = Face | SliceMove | RotationMove;

/** Quarter turns clockwise: 1 = 90°, 2 = 180°, 3 = 270° (i.e. prime). */
export type TurnCount = 1 | 2 | 3;

export interface Move {
  base: MoveBase;
  turns: TurnCount;
  /** Wide turn (Rw / r): outer two layers. Only meaningful for face moves. */
  wide: boolean;
}

export type Vec3 = readonly [number, number, number];

export const FACE_AXIS: Record<Face, Axis> = {
  U: 'y',
  D: 'y',
  R: 'x',
  L: 'x',
  F: 'z',
  B: 'z',
};

export const FACE_SIGN: Record<Face, 1 | -1> = {
  U: 1,
  D: -1,
  R: 1,
  L: -1,
  F: 1,
  B: -1,
};

/**
 * Per-face grid basis, following the standard Kociemba facelet layout
 * (axes: +x → R, +y → U, +z → F). `row` points down the face grid,
 * `col` points right, both as seen by a viewer facing the face with the
 * conventional orientation (U viewed with B at top, D viewed with F at top,
 * all side faces viewed with U at top).
 */
export const FACE_BASIS: Record<Face, { normal: Vec3; row: Vec3; col: Vec3 }> = {
  U: { normal: [0, 1, 0], row: [0, 0, 1], col: [1, 0, 0] },
  R: { normal: [1, 0, 0], row: [0, -1, 0], col: [0, 0, -1] },
  F: { normal: [0, 0, 1], row: [0, -1, 0], col: [1, 0, 0] },
  D: { normal: [0, -1, 0], row: [0, 0, -1], col: [1, 0, 0] },
  L: { normal: [-1, 0, 0], row: [0, -1, 0], col: [0, 0, 1] },
  B: { normal: [0, 0, -1], row: [0, -1, 0], col: [-1, 0, 0] },
};
