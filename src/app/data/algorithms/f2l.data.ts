import { AlgorithmCase } from '../schema';

function f2l(
  n: number,
  subgroup: string,
  moves: string,
  recognition: string,
  mirror?: number,
): AlgorithmCase {
  return {
    id: `f2l-${String(n).padStart(2, '0')}`,
    group: 'F2L',
    subgroup,
    name: `F2L ${n}`,
    moves,
    recognition,
    mirrorId: mirror ? `f2l-${String(mirror).padStart(2, '0')}` : undefined,
  };
}

const BASIC = 'Basic inserts';
const SIDE = 'Corner on top, white sideways';
const UP = 'Corner on top, white up';
const CSLOT = 'Corner in slot';
const ESLOT = 'Edge in slot';
const BOTH = 'Both in slot';

/**
 * All 41 F2L cases for the front-right slot (yellow-top frame, white cross
 * on the bottom). Every algorithm is machine-verified to affect only the
 * top layer and the FR slot; case states derive from the algorithms
 * themselves, so diagrams, player and recognizers stay self-consistent.
 */
export const F2L_CASES: AlgorithmCase[] = [
  f2l(1, BASIC, "U R U' R'", 'White faces you; edge waits at the right with its top color up.', 2),
  f2l(2, BASIC, "y' U' F' U F", 'White faces right; edge waits at the front showing its side color.', 1),
  f2l(3, BASIC, "F' U' F", 'White faces you; edge at the left showing its side color.', 4),
  f2l(4, BASIC, "R U R'", 'White faces right; edge at the back with its top color up.', 3),

  f2l(5, SIDE, "U' R U R' U2 R U' R'", 'White faces you; edge at the back, top color up.', 6),
  f2l(6, SIDE, "Dw F' U' F U2 F' U F", 'White faces right; edge at the left, side color out.', 5),
  f2l(7, SIDE, "U' R U2 R' U2 R U' R'", 'White faces you; edge at the left, top color up.', 8),
  f2l(8, SIDE, "Dw F' U2 F U2 F' U F", 'White faces right; edge at the back, side color out.', 7),
  f2l(9, SIDE, "U' F U' F' Dw F' U' F", 'White faces you; edge at the back, side color out.', 10),
  f2l(10, SIDE, "U' R U R' U R U R'", 'White faces right; edge at the left, top color up.', 9),
  f2l(11, SIDE, "U' F U2 F' Dw F' U' F", 'White faces you; edge at the right, side color out.', 12),
  f2l(12, SIDE, "R U' R' U R U' R' U2 R U' R'", 'White faces right; edge at the front, top color up.', 11),
  f2l(13, SIDE, "Dw F' U F U' F' U' F", 'White faces you; edge at the front, side color out.', 14),
  f2l(14, SIDE, "U' R U' R' U R U R'", 'White faces right; edge at the right, top color up.', 13),
  f2l(15, SIDE, "R' D' R U' R' D R U R U' R'", 'White faces you; edge at the front, top color up.', 16),
  f2l(16, SIDE, "F U' F' U Dw F' U' F", 'White faces right; edge at the right, side color out.', 15),

  f2l(17, UP, "R U2 R' U' R U R'", 'White up; edge at the right, top color up.', 18),
  f2l(18, UP, "y' F' U2 F U F' U' F", 'White up; edge at the front, side color out.', 17),
  f2l(19, UP, "U R U2 R' U R U' R'", 'White up; edge at the back, top color up.', 20),
  f2l(20, UP, "y' U' F' U2 F U' F' U F", 'White up; edge at the left, side color out.', 19),
  f2l(21, UP, "R U' R' U2 R U R'", 'White up; edge at the left, top color up.', 22),
  f2l(22, UP, "y' F' U F U2 F' U' F", 'White up; edge at the back, side color out.', 21),
  f2l(23, UP, "U2 R2 U2 R' U' R U' R2", 'White up; edge at the front, top color up.', 24),
  f2l(24, UP, "F U F' Dw F' U F U' F' U F", 'White up; edge at the right, side color out.', 23),

  f2l(25, CSLOT, "U' R' F R F' R U R'", 'Corner already placed; edge at the right, top color up.', 26),
  f2l(26, CSLOT, "y' F U F U F U' F' U' F'", 'Corner already placed; edge at the front, side color out.', 25),
  f2l(27, CSLOT, "R U' R' U R U' R'", 'Corner in the slot, white to the front; edge at the right.', 28),
  f2l(28, CSLOT, "R U R' U' F R' F' R", 'Corner in the slot, white to the right; edge at the front.', 27),
  f2l(29, CSLOT, "y' F' U' F U F' U' F", 'Corner in the slot, white to the front; edge at the front.', 30),
  f2l(30, CSLOT, "R U R' U' R U R'", 'Corner in the slot, white to the right; edge at the right.', 29),

  f2l(31, ESLOT, "F U' F' Dw F' U F", 'Edge sits in the slot flipped; corner on top, white up.', 32),
  f2l(32, ESLOT, "R U R' U' R U R' U' R U R'", 'Edge solved in the slot; corner on top, white up.', 31),
  f2l(33, ESLOT, "U' R U' R' U2 R U' R'", 'Edge solved in the slot; corner on top, white to the front.', 36),
  f2l(34, ESLOT, "U F' U F U2 F' U F", 'Edge solved in the slot; corner on top, white to the right.', 35),
  f2l(35, ESLOT, "U' R U R' U F' U' F", 'Edge flipped in the slot; corner on top, white to the front.', 34),
  f2l(36, ESLOT, "U F' U' F U' R U R'", 'Edge flipped in the slot; corner on top, white to the right.', 33),

  f2l(37, BOTH, "R' F R F' R U' R' U R U' R' U2 R U' R'", 'Corner placed but the edge sits flipped beside it.'),
  f2l(38, BOTH, "R U' R' U' R U R' U2 R U' R'", 'Both in the slot; corner shows white to the front.', 41),
  f2l(39, BOTH, "R U' R' U R U2 R' U R U' R'", 'Both in the slot; corner white front, edge solved.', 40),
  f2l(40, BOTH, "Rw U' Rw' U2 Rw U Rw' R U R'", 'Both in the slot; corner white to the front, edge flipped.', 39),
  f2l(41, BOTH, "R U' R' Rw U' Rw' U2 Rw U Rw'", 'Both in the slot; corner white to the right, edge flipped.', 38),
];
