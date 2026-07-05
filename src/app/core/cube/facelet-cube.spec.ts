import { describe, expect, it } from 'vitest';

import { FaceletCube } from './facelet-cube';
import { algToString, invertMoves, mirrorAlgLR, parseAlg } from './notation';
import { FACES, Move, MoveBase, TurnCount } from './types';

function apply(cube: FaceletCube, alg: string): FaceletCube {
  return cube.applyMoves(parseAlg(alg));
}

function randomMoves(count: number, seed: number): Move[] {
  // Small deterministic LCG so failures are reproducible.
  let state = seed;
  const next = () => {
    state = (state * 48271) % 2147483647;
    return state;
  };
  const bases: MoveBase[] = ['U', 'R', 'F', 'D', 'L', 'B', 'M', 'E', 'S', 'x', 'y', 'z'];
  return Array.from({ length: count }, () => ({
    base: bases[next() % bases.length],
    turns: ((next() % 3) + 1) as TurnCount,
    wide: next() % 5 === 0,
  }));
}

describe('FaceletCube move engine', () => {
  it('starts solved', () => {
    expect(FaceletCube.solved().isSolved()).toBe(true);
    expect(FaceletCube.solved().toString()).toBe(
      'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB',
    );
  });

  it('any single move applied 4 times is the identity', () => {
    const solved = FaceletCube.solved();
    const bases: MoveBase[] = ['U', 'R', 'F', 'D', 'L', 'B', 'M', 'E', 'S', 'x', 'y', 'z'];
    for (const base of bases) {
      let cube = solved;
      for (let i = 0; i < 4; i++) {
        cube = cube.apply({ base, turns: 1, wide: false });
        // Whole-cube rotations keep the cube "solved"; everything else must not.
        if (i < 3 && !'xyz'.includes(base)) {
          expect(cube.isSolved(), `${base} x${i + 1} should not be solved`).toBe(false);
        }
      }
      expect(cube.equals(solved), `${base} x4 should be identity`).toBe(true);
    }
  });

  it('a move is undone by its inverse', () => {
    const solved = FaceletCube.solved();
    for (const seed of [1, 2, 3, 4, 5]) {
      const moves = randomMoves(25, seed);
      const scrambled = solved.applyMoves(moves);
      expect(scrambled.applyMoves(invertMoves(moves)).equals(solved)).toBe(true);
    }
  });

  it('the sexy move has order 6', () => {
    const solved = FaceletCube.solved();
    let cube = solved;
    for (let i = 0; i < 6; i++) {
      cube = apply(cube, "R U R' U'");
      expect(cube.equals(solved)).toBe(i === 5);
    }
  });

  it('T-perm applied twice is the identity', () => {
    const tPerm = "R U R' U' R' F R2 U' R' U' R U R' F'";
    const once = apply(FaceletCube.solved(), tPerm);
    expect(once.isSolved()).toBe(false);
    expect(apply(once, tPerm).isSolved()).toBe(true);
  });

  it('R turn produces the known facelet layout', () => {
    const cube = apply(FaceletCube.solved(), 'R');
    expect(cube.toString()).toBe(
      'UUFUUFUUFRRRRRRRRRFFDFFDFFDDDBDDBDDBLLLLLLLLLUBBUBBUBB',
    );
  });

  it('cube rotations preserve solvedness', () => {
    for (const alg of ['x', 'y', 'z', "x y' z2", 'x2 y2 z2']) {
      expect(apply(FaceletCube.solved(), alg).isSolved()).toBe(true);
    }
  });

  it('wide moves equal face move + matching rotation on 3x3 (Rw == L x)', () => {
    const a = apply(FaceletCube.solved(), 'Rw');
    const b = apply(FaceletCube.solved(), 'L x');
    expect(a.equals(b)).toBe(true);
  });

  it('slice moves compose with face moves to whole rotations (L\' M\' R == x)', () => {
    const a = apply(FaceletCube.solved(), "L' M' R");
    const b = apply(FaceletCube.solved(), 'x');
    expect(a.equals(b)).toBe(true);
  });

  it('works generically for 2x2 and 4x4', () => {
    for (const size of [2, 4]) {
      const solved = FaceletCube.solved(size);
      let cube = solved;
      for (let i = 0; i < 4; i++) {
        cube = cube.apply({ base: 'R', turns: 1, wide: false });
      }
      expect(cube.equals(solved), `R x4 identity at size ${size}`).toBe(true);

      const moves = randomMoves(30, size).filter((m) => !'MES'.includes(m.base));
      const scrambled = solved.applyMoves(moves);
      expect(scrambled.applyMoves(invertMoves(moves)).equals(solved)).toBe(true);
    }
  });
});

describe('notation', () => {
  it('parses and serializes canonical forms', () => {
    const alg = "R U2 R' F Rw M E' S2 x y' z (R U)2";
    const parsed = parseAlg(alg);
    expect(algToString(parsed)).toBe("R U2 R' F Rw M E' S2 x y' z R U R U");
  });

  it('round-trips generated algorithms', () => {
    for (const seed of [11, 22, 33]) {
      const moves = randomMoves(40, seed);
      const s = algToString(moves);
      expect(algToString(parseAlg(s))).toBe(s);
    }
  });

  it('handles repeated groups', () => {
    const six = parseAlg("(R U R' U')6");
    expect(six).toHaveLength(24);
    expect(FaceletCube.solved().applyMoves(six).isSolved()).toBe(true);
  });

  it('mirror of the right-hand sexy move is the left-hand sexy move', () => {
    expect(mirrorAlgLR("R U R' U'")).toBe("L' U' L U");
  });

  it('mirrored algorithms still solve to identity when applied with their mirror-inverse', () => {
    const alg = "R U R' U' R' F R2 U' R' U' R U R' F'";
    const mirrored = parseAlg(mirrorAlgLR(alg));
    const cube = FaceletCube.solved().applyMoves(mirrored);
    expect(cube.applyMoves(invertMoves(mirrored)).isSolved()).toBe(true);
  });

  it('rejects invalid input', () => {
    expect(() => parseAlg('R Q')).toThrow();
    expect(() => parseAlg('(R U')).toThrow();
  });

  it('face constant order matches the facelet string convention', () => {
    expect(FACES.join('')).toBe('URFDLB');
  });
});
