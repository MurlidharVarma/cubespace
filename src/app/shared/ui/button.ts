import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'tonal' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

@Component({
  // Attribute selector on native button/a keeps semantics and accessibility.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[csButton], a[csButton]',
  template: '<ng-content />',
  host: {
    '[class]': 'hostClasses()',
  },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--sp-2);
      border: 1px solid transparent;
      border-radius: var(--radius-full);
      font-weight: 650;
      cursor: pointer;
      white-space: nowrap;
      user-select: none;
      transition:
        background var(--dur-fast) ease,
        transform var(--dur-fast) var(--ease-snap),
        box-shadow var(--dur-fast) ease;
    }

    :host(:active) {
      transform: scale(0.97);
    }

    :host(:disabled),
    :host(.disabled) {
      opacity: 0.5;
      pointer-events: none;
    }

    :host(.cs-btn--sm) {
      padding: 0.35rem 0.9rem;
      font-size: var(--text-sm);
    }

    :host(.cs-btn--md) {
      padding: 0.55rem 1.25rem;
      font-size: var(--text-md);
    }

    :host(.cs-btn--lg) {
      padding: 0.8rem 1.7rem;
      font-size: var(--text-md);
    }

    :host(.cs-btn--primary) {
      background: var(--cs-gradient-brand);
      color: var(--cs-text-on-primary);
      box-shadow: 0 4px 14px rgb(124 92 255 / 35%);
    }

    :host(.cs-btn--primary:hover) {
      box-shadow: 0 6px 22px rgb(124 92 255 / 50%);
    }

    :host(.cs-btn--tonal) {
      background: var(--cs-primary-soft);
      color: var(--cs-text);
      border-color: var(--cs-border);
    }

    :host(.cs-btn--tonal:hover) {
      background: var(--cs-surface-hover);
    }

    :host(.cs-btn--ghost) {
      background: transparent;
      color: var(--cs-text-soft);
    }

    :host(.cs-btn--ghost:hover) {
      background: var(--cs-surface-hover);
      color: var(--cs-text);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Button {
  readonly variant = input<ButtonVariant>('tonal');
  readonly size = input<ButtonSize>('md');

  protected readonly hostClasses = computed(
    () => `cs-btn cs-btn--${this.variant()} cs-btn--${this.size()}`,
  );
}
