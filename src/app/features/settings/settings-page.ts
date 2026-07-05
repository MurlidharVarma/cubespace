import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { ProgressService } from '../../core/services/progress.service';
import { StorageService } from '../../core/services/storage.service';
import { Button } from '../../shared/ui/button';
import { Card } from '../../shared/ui/card';

@Component({
  selector: 'cs-settings-page',
  imports: [Button, Card],
  template: `
    <div class="container page">
      <header>
        <h1>Settings</h1>
        <p class="text-soft">Preferences live on this device only.</p>
      </header>

      <cs-card>
        <h3>Your data</h3>
        <p class="text-soft">
          Favorites, learned cases and lesson progress are stored locally in your browser.
          Nothing ever leaves your device.
        </p>
        @if (!confirming()) {
          <button csButton variant="tonal" type="button" (click)="confirming.set(true)">
            Reset all progress…
          </button>
        } @else {
          <div class="confirm">
            <span>Really erase everything?</span>
            <button csButton variant="primary" type="button" (click)="reset()">
              Yes, erase
            </button>
            <button csButton variant="ghost" type="button" (click)="confirming.set(false)">
              Keep my data
            </button>
          </div>
        }
      </cs-card>
    </div>
  `,
  styles: `
    .page {
      padding-block: var(--sp-6);
      display: grid;
      gap: var(--sp-5);
      max-width: 640px;
    }

    cs-card {
      display: grid;
      gap: var(--sp-3);
      justify-items: start;
    }

    .confirm {
      display: flex;
      align-items: center;
      gap: var(--sp-2);
      flex-wrap: wrap;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage {
  private readonly storage = inject(StorageService);
  private readonly progressService = inject(ProgressService);

  protected readonly confirming = signal(false);

  protected reset(): void {
    this.progressService.resetAll();
    this.storage.clearAll();
    this.confirming.set(false);
  }
}
