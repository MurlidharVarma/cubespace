import { AlgorithmCase } from '../schema';

function pll(
  letter: string,
  name: string,
  subgroup: string,
  moves: string,
  recognition: string,
  probability: string,
  extra?: Partial<AlgorithmCase>,
): AlgorithmCase {
  return {
    id: `pll-${letter.toLowerCase()}`,
    group: 'PLL',
    subgroup,
    name,
    moves,
    recognition,
    probability,
    ...extra,
  };
}

/** All 21 PLL cases with mainstream two-handed algorithms. */
export const PLL_CASES: AlgorithmCase[] = [
  pll('aa', 'Aa Perm', 'Corners only', "x R' U R' D2 R U' R' D2 R2 x'", 'Headlights on the left; three corners cycle clockwise.', '1/18'),
  pll('ab', 'Ab Perm', 'Corners only', "x R2 D2 R U R' D2 R U' R x'", 'Headlights on the right; three corners cycle counter-clockwise.', '1/18', { mirrorId: 'pll-aa' }),
  pll('e', 'E Perm', 'Corners only', "x' R U' R' D R U R' D' R U R' D R U' R' D' x", 'No headlights anywhere; all four corners swap with neighbors.', '1/36'),
  pll('h', 'H Perm', 'Edges only', 'M2 U M2 U2 M2 U M2', 'All corners solved; opposite edges swap in both directions.', '1/72'),
  pll('ua', 'Ua Perm', 'Edges only', "M2 U M U2 M' U M2", 'Corners solved; three edges cycle counter-clockwise, bar in back.', '1/18'),
  pll('ub', 'Ub Perm', 'Edges only', "M2 U' M U2 M' U' M2", 'Corners solved; three edges cycle clockwise, bar in back.', '1/18', { mirrorId: 'pll-ua' }),
  pll('z', 'Z Perm', 'Edges only', "M' U M2 U M2 U M' U2 M2", 'Corners solved; adjacent edges swap in a zig-zag.', '1/36'),
  pll('f', 'F Perm', 'Swap adjacent corners', "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R", 'One solved column; the opposite edge and corners swap.', '1/18'),
  pll('ja', 'Ja Perm', 'Swap adjacent corners', "x R2 F R F' R U2 r' U r U2 x'", 'Solved 2x1 block front-left; J hooks to the left.', '1/18'),
  pll('jb', 'Jb Perm', 'Swap adjacent corners', "R U R' F' R U R' U' R' F R2 U' R'", 'Solved 2x1 block front-right; J hooks to the right.', '1/18', { mirrorId: 'pll-ja' }),
  pll('t', 'T Perm', 'Swap adjacent corners', "R U R' U' R' F R2 U' R' U' R U R' F'", 'Headlights on the left; bar on the right side.', '1/18'),
  pll('ra', 'Ra Perm', 'Swap adjacent corners', "R U' R' U' R U R D R' U' R D' R' U2 R'", 'Headlights in back; lone edge swaps to the right.', '1/18'),
  pll('rb', 'Rb Perm', 'Swap adjacent corners', "R2 F R U R U' R' F' R U2 R' U2 R", 'Headlights in back; lone edge swaps to the left.', '1/18', { mirrorId: 'pll-ra' }),
  pll('y', 'Y Perm', 'Swap diagonal corners', "F R U' R' U' R U R' F' R U R' U' R' F R F'", 'No headlights; solved corner-edge pairs point front-left.', '1/18'),
  pll('v', 'V Perm', 'Swap diagonal corners', "R' U R' U' y R' F' R2 U' R' U R' F R F y'", 'No headlights; solved block points back-left.', '1/18'),
  pll('na', 'Na Perm', 'Swap diagonal corners', "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'", 'Diagonal swap; blocks step up to the right.', '1/72'),
  pll('nb', 'Nb Perm', 'Swap diagonal corners', "R' U R U' R' F' U' F R U R' F R' F' R U' R", 'Diagonal swap; blocks step up to the left.', '1/72', { mirrorId: 'pll-na' }),
  pll('ga', 'Ga Perm', 'G perms', "R2 U R' U R' U' R U' R2 U' D R' U R D'", 'Headlights on the left with a paired edge behind them.', '1/18'),
  pll('gb', 'Gb Perm', 'G perms', "R' U' R U D' R2 U R' U R U' R U' R2 D", 'Headlights facing you on the left side.', '1/18'),
  pll('gc', 'Gc Perm', 'G perms', "R2 U' R U' R U R' U R2 U D' R U' R' D", 'Headlights on the right with a paired edge behind them.', '1/18'),
  pll('gd', 'Gd Perm', 'G perms', "R U R' U' D R2 U' R U' R' U R' U R2 D'", 'Headlights facing you on the right side.', '1/18'),
];
