import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'cs-stepper',
  template: `
    <ol>
      @for (step of steps(); track $index; let i = $index) {
        <li>
          <button
            type="button"
            [class.done]="i < current()"
            [class.active]="i === current()"
            [attr.aria-current]="i === current() ? 'step' : null"
            (click)="stepSelected.emit(i)"
          >
            <span class="dot">{{ i + 1 }}</span>
            <span class="label">{{ step }}</span>
          </button>
        </li>
      }
    </ol>
  `,
  styles: `
    ol {
      display: flex;
      gap: var(--sp-1);
      list-style: none;
      margin: 0;
      padding: 0;
      overflow-x: auto;
      scrollbar-width: none;
    }

    button {
      display: flex;
      align-items: center;
      gap: var(--sp-2);
      padding: var(--sp-2) var(--sp-3);
      background: none;
      border: none;
      border-radius: var(--radius-full);
      cursor: pointer;
      color: var(--cs-text-faint);
      white-space: nowrap;
    }

    button:hover {
      background: var(--cs-surface-hover);
    }

    .dot {
      display: grid;
      place-items: center;
      width: 1.6rem;
      height: 1.6rem;
      border-radius: 50%;
      font-size: var(--text-xs);
      font-weight: 700;
      background: var(--cs-surface-hover);
      border: 1px solid var(--cs-border);
    }

    .label {
      font-size: var(--text-sm);
      font-weight: 600;
    }

    button.active {
      color: var(--cs-text);
    }

    button.active .dot {
      background: var(--cs-gradient-brand);
      color: var(--cs-text-on-primary);
      border-color: transparent;
    }

    button.done {
      color: var(--cs-text-soft);
    }

    button.done .dot {
      background: color-mix(in srgb, var(--cs-success) 18%, transparent);
      color: var(--cs-success);
      border-color: transparent;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Stepper {
  readonly steps = input.required<string[]>();
  readonly current = input(0);
  readonly stepSelected = output<number>();
}
