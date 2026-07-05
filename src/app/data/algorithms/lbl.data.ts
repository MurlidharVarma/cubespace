import { AlgorithmCase } from '../schema';

function lbl(
  slug: string,
  name: string,
  subgroup: string,
  moves: string,
  recognition: string,
  extra?: Partial<AlgorithmCase>,
): AlgorithmCase {
  return {
    id: `lbl-${slug}`,
    group: 'LBL',
    subgroup,
    name,
    moves,
    recognition,
    ...extra,
  };
}

/**
 * The small algorithm toolkit of the beginner (layer-by-layer) method.
 * Held white-side down throughout, matching the lessons.
 */
export const LBL_CASES: AlgorithmCase[] = [
  lbl(
    'corner-bumper',
    'Corner bumper',
    'First layer',
    "R' D' R D",
    'White corner sits above its home. Repeat 1–5 times until it clicks in.',
    { tags: ['repeat-until-done'] },
  ),
  lbl(
    'middle-right',
    'Middle edge — go right',
    'Second layer',
    "U R U' R' U' F' U F",
    'Top edge matches the front center and needs to travel right.',
    { mirrorId: 'lbl-middle-left' },
  ),
  lbl(
    'middle-left',
    'Middle edge — go left',
    'Second layer',
    "U' L' U L U F U' F'",
    'Top edge matches the front center and needs to travel left.',
    { mirrorId: 'lbl-middle-right' },
  ),
  lbl(
    'yellow-cross',
    'Yellow cross',
    'Last layer',
    "F R U R' U' F'",
    'Dot, L-shape or line on top. Repeat until the yellow cross appears.',
    { tags: ['repeat-until-done'] },
  ),
  lbl(
    'sune',
    'Sune (cycle edges)',
    'Last layer',
    "R U R' U R U2 R'",
    'Yellow cross done; edges need to move around to match the centers.',
  ),
  lbl(
    'corner-shuffle',
    'Corner shuffle',
    'Last layer',
    "U R U' L' U R' U' L",
    'Cycles three top corners. Hold the solved corner front-right.',
    { tags: ['repeat-until-done'] },
  ),
  lbl(
    'final-twist',
    'Final corner twist',
    'Last layer',
    "R' D' R D R' D' R D",
    'Twist the front-right corner until yellow faces up, then turn U to the next.',
    { tags: ['repeat-until-done'] },
  ),
];
