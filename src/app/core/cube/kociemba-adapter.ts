/**
 * Port interface for the two-phase (Kociemba) solver. The app talks to this
 * interface only, so the underlying library (currently `cube-solver`, a pure
 * JS min2phase-style implementation) can be swapped without touching callers.
 *
 * Note: `cube-solver` takes a *move sequence* (scramble), not a facelet
 * string. To get an expert solution for an arbitrary state S, pass the
 * inverse of any known solution of S (our rule-based solvers provide one):
 * inverse(solution) is a generator of S from solved.
 */
export interface SolverPort {
  /** Warm up pruning tables (~1-2 s). Safe to call multiple times. */
  init(): Promise<void>;
  /** Random-state 3x3 scramble. */
  scramble(): Promise<string>;
  /** Near-optimal solution for the state reached by applying `scramble` to solved. */
  solveScramble(scramble: string): Promise<string>;
  /** Optimal-ish CFOP cross solution (cross color on bottom) for a scramble. */
  solveCross(scramble: string): Promise<string>;
}
