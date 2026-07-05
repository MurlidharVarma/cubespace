import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

@Component({
  selector: 'cs-badge',
  template: '<ng-content />',
  host: {
    '[attr.data-tone]': 'tone()',
  },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: var(--sp-1);
      padding: 0.15rem 0.6rem;
      border-radius: var(--radius-full);
      font-size: var(--text-xs);
      font-weight: 700;
      letter-spacing: 0.02em;
      background: var(--cs-surface-hover);
      color: var(--cs-text-soft);
      border: 1px solid var(--cs-border);
    }

    :host([data-tone='primary']) {
      background: var(--cs-primary-soft);
      color: var(--cs-primary);
      border-color: transparent;
    }

    :host([data-tone='success']) {
      background: color-mix(in srgb, var(--cs-success) 15%, transparent);
      color: var(--cs-success);
      border-color: transparent;
    }

    :host([data-tone='warning']) {
      background: color-mix(in srgb, var(--cs-warning) 15%, transparent);
      color: var(--cs-warning);
      border-color: transparent;
    }

    :host([data-tone='danger']) {
      background: color-mix(in srgb, var(--cs-danger) 15%, transparent);
      color: var(--cs-danger);
      border-color: transparent;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Badge {
  readonly tone = input<BadgeTone>('neutral');
}
