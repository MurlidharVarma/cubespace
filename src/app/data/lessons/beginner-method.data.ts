import { LessonStep } from '../schema';

/**
 * The 7-step beginner (layer-by-layer) method. Held white-side down after
 * step 1, matching the CFOP frame used across the app. Demo setups are the
 * inverse of the demo algorithm, so every demo ends with the goal reached.
 */
export const BEGINNER_LESSONS: LessonStep[] = [
  {
    id: 'daisy',
    order: 1,
    title: 'The daisy',
    goal: 'Four white edges around the yellow center — like petals on a flower.',
    body: [
      'Hold the cube with the yellow center on top. Find the four edge pieces that have white on them and bring each one to the top, so the white stickers sit around the yellow center like a daisy.',
      'There is no algorithm here — just turn faces to float each white edge up to the top. You cannot break anything yet, so play freely. This step teaches you how pieces move.',
    ],
    demos: [
      {
        setup: '',
        alg: "F' U' R U",
        caption: 'Two petals being brought up to the daisy.',
      },
    ],
    practiceScrambles: ["F2 R2 U' B2 D L2 F' R", "R U2 F D' L2 B U' F2"],
  },
  {
    id: 'white-cross',
    order: 2,
    title: 'The white cross',
    goal: 'A white plus on the bottom with matching side colors.',
    body: [
      'Now turn each petal down to the bottom: spin the top until a petal’s side color matches the center below it, then turn that face twice. The white sticker lands on the bottom — one arm of your cross.',
      'Repeat for all four petals. When you finish, flip the cube over in your mind: white cross on the bottom, and each cross edge matches its center. From now on we always hold the cube white-side down.',
    ],
    demos: [
      {
        setup: '',
        alg: 'U F2',
        caption: 'Match a petal to its center, then turn that face twice.',
      },
    ],
    practiceScrambles: ["L2 D R' F2 U B2 L D2", "B2 U' R2 F D' L F2 U2"],
  },
  {
    id: 'white-corners',
    order: 3,
    title: 'White corners',
    goal: 'The whole first layer solved — white face complete on the bottom.',
    body: [
      'Find a corner with white on it in the top layer, and move it directly above its home (the spot between the two matching centers).',
      'Now use the corner bumper: R\' D\' R D. Repeat it — one, three, or five times — until the corner drops in with white facing down. It looks repetitive because it is: the bumper is the only move you need.',
    ],
    demos: [
      {
        setup: '',
        alg: "R' D' R D R' D' R D",
        caption: 'The corner bumper seats a corner in two rounds here.',
      },
    ],
    practiceScrambles: ["R U R' U' F2 D2 B U2", "L' U2 R D2 F U' B2 L2"],
  },
  {
    id: 'middle-layer',
    order: 4,
    title: 'The middle layer',
    goal: 'Two layers done — only the yellow layer remains.',
    body: [
      'Look for a top-layer edge with no yellow on it. Turn the top until its front color matches a center, making an upside-down T.',
      'If the edge needs to travel right, play the “go right” moves. If it needs to travel left, play the mirror “go left” version. If an edge is stuck in the middle layer facing the wrong way, insert any other edge into its spot to pop it out, then solve it normally.',
    ],
    demos: [
      {
        setup: '',
        alg: "U R U' R' U' F' U F",
        caption: 'Middle edge going right.',
      },
      {
        setup: '',
        alg: "U' L' U L U F U' F'",
        caption: 'Middle edge going left.',
      },
    ],
    practiceScrambles: ["U R U' R' U' F' U F U2", "U' L' U L U F U' F' U"],
  },
  {
    id: 'yellow-cross',
    order: 5,
    title: 'The yellow cross',
    goal: 'A yellow plus on top (side colors don’t matter yet).',
    body: [
      'Look only at the yellow stickers on top. You’ll see a dot, an L-shape, a line — or already a cross.',
      'Hold the cube so the L sits in the back-left (or the line runs left-right), then play F R U R\' U\' F\'. Repeat up to three times; each round upgrades your shape until the yellow cross appears.',
    ],
    demos: [
      {
        setup: '',
        alg: "F R U R' U' F'",
        caption: 'One round of the yellow-cross algorithm.',
      },
    ],
    practiceScrambles: ["F R U R' U' F' U2", "F R U R' U' F' U F R U R' U' F'"],
  },
  {
    id: 'yellow-edges',
    order: 6,
    title: 'Match the yellow edges',
    goal: 'Cross edges match their side centers — the top looks like a plus that belongs.',
    body: [
      'Spin the top until as many cross edges as possible match their side centers. Two matching (next to each other or opposite) is the usual best.',
      'Hold a matching edge at the back and one on the right if you can, then play Sune: R U R\' U R U2 R\'. Re-check, spin, and repeat until all four match.',
    ],
    demos: [
      {
        setup: '',
        alg: "R U R' U R U2 R'",
        caption: 'Sune cycles three edges around.',
      },
    ],
    practiceScrambles: ["R U R' U R U2 R' U", "R U2 R' U' R U' R' U2"],
  },
  {
    id: 'yellow-corners',
    order: 7,
    title: 'Finish the corners',
    goal: 'Cube solved!',
    body: [
      'First, put each yellow corner in its right spot (colors matching its three surrounding centers — twisting doesn’t matter yet). Find one already correct, hold it front-right, and play the corner shuffle: U R U\' L\' U R\' U\' L. Repeat until all corners sit in their homes.',
      'Then hold the cube with an unsolved corner at the front-right and play the bumper R\' D\' R D until yellow faces up. The cube will look broken mid-way — trust it. Turn only the top (U) to bring the next unsolved corner to the front-right and bump again. The last bump snaps everything back — solved!',
    ],
    demos: [
      {
        setup: '',
        alg: "U R U' L' U R' U' L",
        caption: 'The corner shuffle cycles three corners.',
      },
      {
        setup: '',
        alg: "R' D' R D R' D' R D",
        caption: 'Bump until yellow faces up, then U to the next corner.',
      },
    ],
    practiceScrambles: ["U R U' L' U R' U' L U2", "L' U R U' L U R' U'"],
  },
];

export function lessonByOrder(order: number): LessonStep | undefined {
  return BEGINNER_LESSONS.find((l) => l.order === order);
}
