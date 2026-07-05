import { Injectable } from '@angular/core';

const PREFIX = 'cubespace.v1.';

/**
 * Thin versioned localStorage wrapper. All persisted app state (settings,
 * progress, favorites, scan calibration) goes through here so the storage
 * schema stays greppable and migratable.
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  read<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  }

  write<T>(key: string, value: T): void {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // Storage full or unavailable (private browsing) — degrade silently.
    }
  }

  remove(key: string): void {
    try {
      localStorage.removeItem(PREFIX + key);
    } catch {
      // ignore
    }
  }

  clearAll(): void {
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(PREFIX)) {
          localStorage.removeItem(key);
        }
      }
    } catch {
      // ignore
    }
  }
}
