import { describe, expect, it } from 'vitest';

import { CubieCube, validateCube } from './cubie-cube';
import { FaceletCube } from './facelet-cube';
import { parseAlg } from './notation';
import { Move, MoveBase, TurnCount } from './types';

function randomFaceMoves(count: number, seed: number): Move[] {
  let state = seed;
  const next = () => {
    state = (state * 48271) % 2147483647;
    return state;
  };
  const bases: MoveBase[] = ['U', 'R', 'F', 'D', 'L', 'B'];
  return Array.from({ length: count }, () => ({
    base: bases[next() % bases.length],
    turns: ((next() % 3) + 1) as TurnCount,
    wide: false,
  }));
}

describe('CubieCube', () => {
  it('solved facelet cube maps to solved cubie cube and back', () => {
    const cubie = CubieCube.fromFacelet(FaceletCube.solved());
    expect(cubie.isSolved()).toBe(true);
    expect(cubie.toFacelet().isSolved()).toBe(true);
  });

  it('facelet -> cubie -> facelet round-trips on 500 random states', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const cube = FaceletCube.solved().applyMoves(randomFaceMoves(20, seed));
      const roundTripped = CubieCube.fromFacelet(cube).toFacelet();
      expect(roundTripped.equals(cube), `seed ${seed}`).toBe(true);
    }
  });

  it('T-perm swaps exactly two corners and two edges', () => {
    const cube = FaceletCube.solved().applyMoves(
      parseAlg("R U R' U' R' F R2 U' R' U' R U R' F'"),
    );
    const cubie = CubieCube.fromFacelet(cube);
    const cornerMoves = cubie.cp.filter((p, i) => p !== i).length;
    const edgeMoves = cubie.ep.filter((p, i) => p !== i).length;
    expect(cornerMoves).toBe(2);
    expect(edgeMoves).toBe(2);
    expect(cubie.co.every((o) => o === 0)).toBe(true);
    expect(cubie.eo.every((o) => o === 0)).toBe(true);
  });
});

describe('validateCube', () => {
  it('accepts any reachable state', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const cube = FaceletCube.solved().applyMoves(randomFaceMoves(25, seed));
      expect(validateCube(cube).ok, `seed ${seed}`).toBe(true);
    }
  });

  it('rejects a single twisted corner', () => {
    const f = [...FaceletCube.solved().facelets];
    // Twist URF corner: U9(8) -> R, R1(9) -> F, F3(20) -> U
    f[8] = 1;
    f[9] = 2;
    f[20] = 0;
    const result = validateCube(FaceletCube.fromFacelets(f));
    expect(result.ok).toBe(false);
    expect(result.reason).toMatch(/twisted/i);
  });

  it('rejects a single flipped edge', () => {
    const f = [...FaceletCube.solved().facelets];
    // Flip UF edge: U8(7) <-> F2(19)
    f[7] = 2;
    f[19] = 0;
    const result = validateCube(FaceletCube.fromFacelets(f));
    expect(result.ok).toBe(false);
    expect(result.reason).toMatch(/flipped/i);
  });

  it('rejects two swapped edges (parity)', () => {
    const f = [...FaceletCube.solved().facelets];
    // Swap UF and UR edges without flipping.
    f[7] = 0; // U8 stays U
    f[19] = 1; // F2 -> R
    f[5] = 0; // U6 stays U
    f[10] = 2; // R2 -> F
    const result = validateCube(FaceletCube.fromFacelets(f));
    expect(result.ok).toBe(false);
    expect(result.reason).toMatch(/parity/i);
  });

  it('rejects wrong color counts', () => {
    const f = [...FaceletCube.solved().facelets];
    f[0] = 1;
    expect(validateCube(FaceletCube.fromFacelets(f)).ok).toBe(false);
  });
});
