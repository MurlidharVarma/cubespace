import {
  Axis,
  ColorIndex,
  Face,
  FACE_AXIS,
  FACE_BASIS,
  FACE_SIGN,
  FACES,
  Move,
  Vec3,
} from './types';

/**
 * Sticker positions live on an integer lattice: cubie centers sit at odd
 * coordinates in [-(n-1), n-1] (steps of 2) and a sticker sits at its cubie
 * center with the normal component pushed out to ±n. Quarter turns are exact
 * 90° integer rotations of that lattice, so move permutations are *derived*
 * rather than hand-tabulated — one convention shared by the engine, the
 * solvers and the 3D viewer.
 */

interface StickerInfo {
  face: Face;
  row: number;
  col: number;
  /** Sticker lattice position. */
  pos: Vec3;
  /** Owning cubie center (odd lattice coordinates). */
  cubie: Vec3;
  normal: Vec3;
}

const AXIS_INDEX: Record<Axis, 0 | 1 | 2> = { x: 0, y: 1, z: 2 };

/** Clockwise quarter turn (viewed facing the given face) as a lattice rotation. */
function rotateForFace(face: Face, [x, y, z]: Vec3): Vec3 {
  switch (face) {
    case 'R': // -90° about +x
      return [x, z, -y];
    case 'L': // +90° about +x
      return [x, -z, y];
    case 'U': // -90° about +y
      return [-z, y, x];
    case 'D': // +90° about +y
      return [z, y, -x];
    case 'F': // -90° about +z
      return [y, -x, z];
    case 'B': // +90° about +z
      return [-y, x, z];
  }
}

function stickerToCubie(pos: Vec3, n: number): Vec3 {
  return pos.map((v) => (Math.abs(v) === n ? Math.sign(v) * (n - 1) : v)) as unknown as Vec3;
}

interface Layout {
  stickers: StickerInfo[];
  indexOf: Map<string, number>;
  /** face+depth quarter-turn permutations: perm[i] = destination of sticker i. */
  quarterPerms: Map<string, number[]>;
}

const layoutCache = new Map<number, Layout>();

function key(v: Vec3): string {
  return `${v[0]},${v[1]},${v[2]}`;
}

export function getLayout(n: number): Layout {
  let layout = layoutCache.get(n);
  if (layout) {
    return layout;
  }

  const stickers: StickerInfo[] = [];
  const indexOf = new Map<string, number>();
  for (const face of FACES) {
    const { normal, row, col } = FACE_BASIS[face];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const ro = 2 * r - (n - 1);
        const co = 2 * c - (n - 1);
        const pos: Vec3 = [
          n * normal[0] + ro * row[0] + co * col[0],
          n * normal[1] + ro * row[1] + co * col[1],
          n * normal[2] + ro * row[2] + co * col[2],
        ];
        indexOf.set(key(pos), stickers.length);
        stickers.push({ face, row: r, col: c, pos, cubie: stickerToCubie(pos, n), normal });
      }
    }
  }

  layout = { stickers, indexOf, quarterPerms: new Map() };
  layoutCache.set(n, layout);
  return layout;
}

/** Quarter-turn permutation for one layer of a face turn (clockwise). */
function quarterPerm(n: number, face: Face, depth: number): number[] {
  const layout = getLayout(n);
  const cacheKey = `${face}:${depth}`;
  const cached = layout.quarterPerms.get(cacheKey);
  if (cached) {
    return cached;
  }

  const axis = AXIS_INDEX[FACE_AXIS[face]];
  const layerCoord = FACE_SIGN[face] * (n - 1 - 2 * depth);
  const perm = layout.stickers.map((s, i) => {
    if (s.cubie[axis] !== layerCoord) {
      return i;
    }
    const target = layout.indexOf.get(key(rotateForFace(face, s.pos)));
    if (target === undefined) {
      throw new Error(`Rotation left the lattice for sticker ${i} (${face} depth ${depth})`);
    }
    return target;
  });
  layout.quarterPerms.set(cacheKey, perm);
  return perm;
}

/**
 * Expand a move into elementary (face, depth) quarter-turn layer sets.
 * Shared by the engine and the 3D viewer (to pick which cubies rotate).
 */
export function resolveMove(move: Move, n: number): { face: Face; depths: number[] } {
  const mid = (n - 1) / 2;
  switch (move.base) {
    case 'M':
      if (n % 2 === 0) throw new Error('M is undefined for even cube sizes');
      return { face: 'L', depths: [mid] };
    case 'E':
      if (n % 2 === 0) throw new Error('E is undefined for even cube sizes');
      return { face: 'D', depths: [mid] };
    case 'S':
      if (n % 2 === 0) throw new Error('S is undefined for even cube sizes');
      return { face: 'F', depths: [mid] };
    case 'x':
      return { face: 'R', depths: Array.from({ length: n }, (_, d) => d) };
    case 'y':
      return { face: 'U', depths: Array.from({ length: n }, (_, d) => d) };
    case 'z':
      return { face: 'F', depths: Array.from({ length: n }, (_, d) => d) };
    default:
      return {
        face: move.base,
        depths: move.wide ? [0, 1] : [0],
      };
  }
}

export class FaceletCube {
  private constructor(
    readonly size: number,
    /** Color per sticker, in face-major (U R F D L B), row-major order. */
    readonly facelets: Uint8Array,
  ) {}

  static solved(size = 3): FaceletCube {
    const facelets = new Uint8Array(6 * size * size);
    for (let f = 0; f < 6; f++) {
      facelets.fill(f, f * size * size, (f + 1) * size * size);
    }
    return new FaceletCube(size, facelets);
  }

  static fromFacelets(facelets: ArrayLike<number>, size = 3): FaceletCube {
    if (facelets.length !== 6 * size * size) {
      throw new Error(`Expected ${6 * size * size} facelets, got ${facelets.length}`);
    }
    return new FaceletCube(size, Uint8Array.from(facelets as ArrayLike<number>));
  }

  /** Parse a Kociemba-style facelet string, e.g. 'UUUUUUUUURRR…' (URFDLB order). */
  static fromString(s: string, size = 3): FaceletCube {
    const clean = s.trim();
    const facelets = new Uint8Array(clean.length);
    for (let i = 0; i < clean.length; i++) {
      const idx = FACES.indexOf(clean[i] as Face);
      if (idx < 0) {
        throw new Error(`Invalid facelet letter '${clean[i]}' at ${i}`);
      }
      facelets[i] = idx;
    }
    return FaceletCube.fromFacelets(facelets, size);
  }

  clone(): FaceletCube {
    return new FaceletCube(this.size, this.facelets.slice());
  }

  apply(move: Move): FaceletCube {
    const { face, depths } = resolveMove(move, this.size);
    let result: Uint8Array = this.facelets;
    for (let t = 0; t < move.turns; t++) {
      for (const depth of depths) {
        const perm = quarterPerm(this.size, face, depth);
        const next = new Uint8Array(result.length);
        for (let i = 0; i < result.length; i++) {
          next[perm[i]] = result[i];
        }
        result = next;
      }
    }
    return new FaceletCube(this.size, result);
  }

  applyMoves(moves: readonly Move[]): FaceletCube {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    let cube: FaceletCube = this;
    for (const move of moves) {
      cube = cube.apply(move);
    }
    return cube;
  }

  colorAt(face: Face, row: number, col: number): ColorIndex {
    const n = this.size;
    return this.facelets[FACES.indexOf(face) * n * n + row * n + col] as ColorIndex;
  }

  isSolved(): boolean {
    const n2 = this.size * this.size;
    for (let f = 0; f < 6; f++) {
      for (let i = f * n2; i < (f + 1) * n2; i++) {
        if (this.facelets[i] !== this.facelets[f * n2]) {
          return false;
        }
      }
    }
    return true;
  }

  equals(other: FaceletCube): boolean {
    if (other.size !== this.size) {
      return false;
    }
    return this.facelets.every((v, i) => v === other.facelets[i]);
  }

  /** Kociemba facelet string (URFDLB face order, face letters as colors). */
  toString(): string {
    let s = '';
    for (const c of this.facelets) {
      s += FACES[c];
    }
    return s;
  }
}
