import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'cs-card',
  template: '<ng-content />',
  host: {
    '[class.interactive]': 'interactive()',
  },
  styles: `
    :host {
      display: block;
      background: var(--cs-surface);
      border: 1px solid var(--cs-border);
      border-radius: var(--radius-lg);
      padding: var(--sp-5);
    }

    :host(.interactive) {
      cursor: pointer;
      transition:
        transform var(--dur-med) var(--ease-out),
        box-shadow var(--dur-med) var(--ease-out),
        border-color var(--dur-med) ease;
    }

    :host(.interactive:hover) {
      transform: translateY(-3px);
      border-color: var(--cs-primary);
      box-shadow: var(--shadow-md);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Card {
  readonly interactive = input(false);
}
