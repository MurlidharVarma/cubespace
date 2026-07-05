export type AlgorithmGroup = 'F2L' | 'OLL' | 'PLL' | 'LBL';

export interface AlgorithmCase {
  /** Stable id, e.g. 'oll-27', 'pll-t', 'f2l-06', 'lbl-sune'. */
  id: string;
  group: AlgorithmGroup;
  /** Display cluster inside the group, e.g. 'Sune shapes', 'Adjacent swap'. */
  subgroup: string;
  name: string;
  /** Primary algorithm in standard notation. */
  moves: string;
  /** Alternative fingerings / variants. */
  alternatives?: string[];
  /** Id of the left-right mirrored case, when one exists. */
  mirrorId?: string;
  /** Human recognition hint. */
  recognition?: string;
  /** Case probability during a solve, e.g. '1/54'. */
  probability?: string;
  tags?: string[];
}

export interface LessonDemo {
  /** Moves applied instantly to set the demo state up (may be ''). */
  setup: string;
  /** The algorithm the demo plays. */
  alg: string;
  caption: string;
}

export interface LessonStep {
  id: string;
  order: number;
  title: string;
  goal: string;
  /** Short paragraphs of lesson copy (plain text, rendered as <p>). */
  body: string[];
  demos: LessonDemo[];
  practiceScrambles?: string[];
}

export interface NotationEntry {
  symbol: string;
  name: string;
  description: string;
  category: 'face' | 'wide' | 'slice' | 'rotation';
}
