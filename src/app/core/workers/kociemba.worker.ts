import { initialize, scramble, solve } from 'cube-solver';

interface SolverRequest {
  id: number;
  type: 'init' | 'scramble' | 'solve' | 'cross';
  alg?: string;
}

interface SolverResponse {
  id: number;
  ok: boolean;
  result?: string;
  error?: string;
}

// The worker global's postMessage takes a single argument (unlike window's).
const workerScope = self as unknown as { postMessage(message: SolverResponse): void };

addEventListener('message', (event) => {
  const request = (event as MessageEvent<SolverRequest>).data;
  try {
    let result = '';
    switch (request.type) {
      case 'init':
        initialize('kociemba');
        break;
      case 'scramble':
        result = scramble('3x3');
        break;
      case 'solve':
        result = solve(request.alg ?? '', 'kociemba');
        break;
      case 'cross':
        result = solve(request.alg ?? '', 'cross');
        break;
    }
    workerScope.postMessage({ id: request.id, ok: true, result });
  } catch (e) {
    workerScope.postMessage({ id: request.id, ok: false, error: (e as Error).message });
  }
});
