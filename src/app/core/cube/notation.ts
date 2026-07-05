import { Face, Move, MoveBase, TurnCount } from './types';

/**
 * Standard WCA-style notation:
 *   Face turns:      U D L R F B  (+ ' for counter-clockwise, 2 for half turn)
 *   Wide turns:      Uw / u  etc. (outer two layers)
 *   Slice moves:     M E S
 *   Rotations:       x y z
 *   Groups:          (R U R' U')3  — repeated subsequences
 */

const FACE_LETTERS = 'URFDLB';
const SLICE_LETTERS = 'MES';
const ROTATION_LETTERS = 'xyz';

class Parser {
  private pos = 0;

  constructor(private readonly input: string) {}

  parse(): Move[] {
    const moves = this.sequence();
    this.skipWhitespace();
    if (this.pos < this.input.length) {
      throw new Error(`Unexpected '${this.input[this.pos]}' at position ${this.pos}`);
    }
    return moves;
  }

  private sequence(stopAtParen = false): Move[] {
    const moves: Move[] = [];
    for (;;) {
      this.skipWhitespace();
      const ch = this.input[this.pos];
      if (ch === undefined || (stopAtParen && ch === ')')) {
        return moves;
      }
      if (ch === '(') {
        this.pos++;
        const inner = this.sequence(true);
        this.skipWhitespace();
        if (this.input[this.pos] !== ')') {
          throw new Error(`Missing ')' at position ${this.pos}`);
        }
        this.pos++;
        const repeat = this.readNumber() ?? 1;
        for (let i = 0; i < repeat; i++) {
          moves.push(...inner);
        }
        continue;
      }
      moves.push(this.move());
    }
  }

  private move(): Move {
    const ch = this.input[this.pos];
    let base: MoveBase;
    let wide = false;

    if (FACE_LETTERS.includes(ch)) {
      base = ch as MoveBase;
      this.pos++;
      if (this.input[this.pos] === 'w') {
        wide = true;
        this.pos++;
      }
    } else if (FACE_LETTERS.toLowerCase().includes(ch)) {
      base = ch.toUpperCase() as Face;
      wide = true;
      this.pos++;
    } else if (SLICE_LETTERS.includes(ch) || ROTATION_LETTERS.includes(ch)) {
      base = ch as MoveBase;
      this.pos++;
    } else {
      throw new Error(`Unexpected '${ch}' at position ${this.pos}`);
    }

    return { base, wide, turns: this.suffix() };
  }

  /** Handles '', 2, ', 2', '2 — all normalized to 1|2|3 clockwise quarter turns. */
  private suffix(): TurnCount {
    let amount = 1;
    let prime = false;
    const num = this.readNumber();
    if (num !== null) {
      amount = num;
    }
    if (this.input[this.pos] === "'" || this.input[this.pos] === '’') {
      prime = true;
      this.pos++;
      const num2 = this.readNumber();
      if (num2 !== null) {
        amount = num2;
      }
    }
    const mod = ((amount % 4) + 4) % 4;
    if (mod === 0) {
      return prime ? 3 : 1; // 'R4' is odd input; treat as identity-avoiding single
    }
    return (prime ? (4 - mod) % 4 || 3 : mod) as TurnCount;
  }

  private readNumber(): number | null {
    let s = '';
    while (/[0-9]/.test(this.input[this.pos] ?? '')) {
      s += this.input[this.pos++];
    }
    return s ? Number(s) : null;
  }

  private skipWhitespace(): void {
    while (/[\s,]/.test(this.input[this.pos] ?? '')) {
      this.pos++;
    }
  }
}

export function parseAlg(alg: string): Move[] {
  return new Parser(alg).parse();
}

export function moveToString(move: Move): string {
  const wide = move.wide && FACE_LETTERS.includes(move.base) ? 'w' : '';
  const suffix = move.turns === 2 ? '2' : move.turns === 3 ? "'" : '';
  return `${move.base}${wide}${suffix}`;
}

export function algToString(moves: readonly Move[]): string {
  return moves.map(moveToString).join(' ');
}

export function invertMoves(moves: readonly Move[]): Move[] {
  return [...moves].reverse().map((m) => ({
    ...m,
    turns: m.turns === 2 ? 2 : m.turns === 1 ? 3 : 1,
  }));
}

export function invertAlg(alg: string): string {
  return algToString(invertMoves(parseAlg(alg)));
}

/**
 * Mirror an algorithm across the M plane (left↔right). Swaps R↔L and inverts
 * every direction — the standard way F2L/OLL mirror cases are generated.
 */
export function mirrorMovesLR(moves: readonly Move[]): Move[] {
  return moves.map((m) => {
    let base = m.base;
    if (base === 'R') base = 'L';
    else if (base === 'L') base = 'R';
    return { ...m, base, turns: m.turns === 2 ? 2 : m.turns === 1 ? 3 : 1 };
  });
}

export function mirrorAlgLR(alg: string): string {
  return algToString(mirrorMovesLR(parseAlg(alg)));
}
