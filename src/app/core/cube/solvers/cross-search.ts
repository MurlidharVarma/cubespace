import { EDGE_FACELETS } from '../cubie-cube';
import { FaceletCube } from '../facelet-cube';
import { Face, Move } from '../types';
import { ALL_FACE_MOVES, centerColor, findEdge } from './solver-utils';

/**
 * Optimal-ish CFOP cross solver: IDDFS to depth 8 (the cross God's number)
 * over just the four cross edges, each tracked as (slot 0-11, flip 0-1).
 * The heuristic is the exact single-edge distance, precomputed by BFS over
 * the 24 states of a lone edge — admissible under max().
 */

interface EdgeState {
  slot: number;
  flip: number;
}

/** transition[moveIdx][slot * 2 + flip] -> slot' * 2 + flip' */
let transitionTable: Int8Array[] | undefined;

function buildTransitions(): Int8Array[] {
  const table: Int8Array[] = [];
  for (const m of ALL_FACE_MOVES) {
    const row = new Int8Array(24);
    for (let slot = 0; slot < 12; slot++) {
      // Mark the edge with sentinel colors 1 and 2 on an otherwise-0 board.
      const board = new Uint8Array(54);
      board[EDGE_FACELETS[slot][0]] = 1;
      board[EDGE_FACELETS[slot][1]] = 2;
      const moved = FaceletCube.fromFacelets(board).apply(m).facelets;
      for (let s2 = 0; s2 < 12; s2++) {
        const a = moved[EDGE_FACELETS[s2][0]];
        const b = moved[EDGE_FACELETS[s2][1]];
        if (a + b === 3) {
          row[slot * 2] = s2 * 2 + (a === 1 ? 0 : 1);
          row[slot * 2 + 1] = s2 * 2 + (a === 1 ? 1 : 0);
        }
      }
    }
    table.push(row);
  }
  return table;
}

/** distance[targetSlot][slot * 2 + flip] via BFS on a lone edge. */
let distanceTables: Uint8Array[] | undefined;

function buildDistances(transitions: Int8Array[]): Uint8Array[] {
  const tables: Uint8Array[] = [];
  for (let target = 0; target < 12; target++) {
    const dist = new Uint8Array(24).fill(255);
    const goal = target * 2; // flip 0: first facelet (D sticker) in place
    dist[goal] = 0;
    const queue = [goal];
    while (queue.length) {
      const cur = queue.shift()!;
      for (const row of transitions) {
        // BFS backwards works because every move's inverse is also a move.
        const next = row[cur];
        if (dist[next] === 255) {
          dist[next] = dist[cur] + 1;
          queue.push(next);
        }
      }
    }
    tables.push(dist);
  }
  return tables;
}

function tables(): { transitions: Int8Array[]; distances: Uint8Array[] } {
  transitionTable ??= buildTransitions();
  distanceTables ??= buildDistances(transitionTable);
  return { transitions: transitionTable, distances: distanceTables };
}

export interface CrossResult {
  moves: Move[];
  nodes: number;
}

// The cross God's number is 8, and the max-of-exact-single-edge-distances
// heuristic is admissible, so depth-8 IDDFS always succeeds. The budget is a
// safety net only.
const MAX_DEPTH = 8;
const NODE_BUDGET = 50_000_000;

/** Solve the cross (D-center color) of the given cube. */
export function solveCross(cube: FaceletCube): CrossResult | undefined {
  const { transitions, distances } = tables();

  const crossColor = centerColor(cube, 'D');
  const sideFaces: Face[] = ['R', 'F', 'L', 'B'];
  // Home slots DR DF DL DB = 4..7 in EDGE_SLOTS order.
  const homeSlots = [4, 5, 6, 7];

  const edges: EdgeState[] = sideFaces.map((face) => {
    const loc = findEdge(cube, crossColor, centerColor(cube, face));
    return {
      slot: loc.slotIndex,
      flip: loc.colors[0] === crossColor ? 0 : 1,
    };
  });

  const targets = homeSlots.map((slot) => distances[slot]);
  const state = edges.map((e) => e.slot * 2 + e.flip);
  const goal = homeSlots.map((slot) => slot * 2);

  const heuristic = (s: number[]): number => {
    let h = 0;
    for (let i = 0; i < 4; i++) {
      const d = targets[i][s[i]];
      if (d > h) {
        h = d;
      }
    }
    return h;
  };

  let nodes = 0;
  const path: number[] = [];

  const dfs = (s: number[], depth: number, lastAxisFace: number): boolean => {
    const h = heuristic(s);
    if (h === 0 && s.every((v, i) => v === goal[i])) {
      return true;
    }
    if (h > depth || nodes > NODE_BUDGET) {
      return false;
    }
    for (let mi = 0; mi < ALL_FACE_MOVES.length; mi++) {
      const face = Math.floor(mi / 3);
      if (face === lastAxisFace) {
        continue; // never turn the same face twice in a row
      }
      nodes++;
      const row = transitions[mi];
      const next = [row[s[0]], row[s[1]], row[s[2]], row[s[3]]];
      path.push(mi);
      if (dfs(next, depth - 1, face)) {
        return true;
      }
      path.pop();
    }
    return false;
  };

  for (let depth = heuristic(state); depth <= MAX_DEPTH; depth++) {
    path.length = 0;
    if (dfs(state, depth, -1)) {
      return { moves: path.map((mi) => ALL_FACE_MOVES[mi]), nodes };
    }
    if (nodes > NODE_BUDGET) {
      return undefined;
    }
  }
  return undefined;
}
