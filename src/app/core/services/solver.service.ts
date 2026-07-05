import { Injectable, signal } from '@angular/core';

import { SolverPort } from '../cube/kociemba-adapter';

interface Pending {
  resolve: (value: string) => void;
  reject: (reason: Error) => void;
}

/**
 * Web-worker-backed Kociemba solver. Pruning-table initialization (~1-2 s)
 * runs off the main thread; call warmUp() from feature pages that will need
 * scrambles/solves soon so the first real request is instant.
 */
@Injectable({ providedIn: 'root' })
export class SolverService implements SolverPort {
  readonly ready = signal(false);

  private worker?: Worker;
  private nextId = 0;
  private readonly pending = new Map<number, Pending>();
  private initPromise?: Promise<void>;

  warmUp(): void {
    if (this.initPromise) {
      return;
    }
    const idle =
      'requestIdleCallback' in globalThis
        ? (cb: () => void) => requestIdleCallback(() => cb(), { timeout: 4000 })
        : (cb: () => void) => setTimeout(cb, 500);
    idle(() => void this.init().catch(() => undefined));
  }

  init(): Promise<void> {
    this.initPromise ??= this.call('init').then(() => {
      this.ready.set(true);
    });
    return this.initPromise;
  }

  async scramble(): Promise<string> {
    await this.init();
    return this.call('scramble');
  }

  async solveScramble(scrambleAlg: string): Promise<string> {
    await this.init();
    return this.call('solve', scrambleAlg);
  }

  async solveCross(scrambleAlg: string): Promise<string> {
    // The cross solver initializes quickly on its own; no kociemba init needed.
    return this.call('cross', scrambleAlg);
  }

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('../workers/kociemba.worker', import.meta.url), {
        type: 'module',
      });
      this.worker.onmessage = ({ data }) => {
        const entry = this.pending.get(data.id);
        if (!entry) {
          return;
        }
        this.pending.delete(data.id);
        if (data.ok) {
          entry.resolve(data.result ?? '');
        } else {
          entry.reject(new Error(data.error ?? 'Solver error'));
        }
      };
      this.worker.onerror = (event) => {
        const error = new Error(event.message || 'Solver worker crashed');
        for (const entry of this.pending.values()) {
          entry.reject(error);
        }
        this.pending.clear();
      };
    }
    return this.worker;
  }

  private call(type: 'init' | 'scramble' | 'solve' | 'cross', alg?: string): Promise<string> {
    const id = this.nextId++;
    return new Promise<string>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ensureWorker().postMessage({ id, type, alg });
    });
  }
}
