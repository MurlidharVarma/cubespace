import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'cs-progress-ring',
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" [attr.viewBox]="viewBox()" role="img"
         [attr.aria-label]="'Progress: ' + clamped() + '%'">
      <circle
        class="track"
        [attr.cx]="center()"
        [attr.cy]="center()"
        [attr.r]="radius()"
        [attr.stroke-width]="stroke()"
      />
      <circle
        class="value"
        [attr.cx]="center()"
        [attr.cy]="center()"
        [attr.r]="radius()"
        [attr.stroke-width]="stroke()"
        [attr.stroke-dasharray]="circumference()"
        [attr.stroke-dashoffset]="dashOffset()"
      />
    </svg>
    <span class="label"><ng-content /></span>
  `,
  styles: `
    :host {
      position: relative;
      display: inline-grid;
      place-items: center;
    }

    svg {
      transform: rotate(-90deg);
    }

    circle {
      fill: none;
    }

    .track {
      stroke: var(--cs-border);
    }

    .value {
      stroke: var(--cs-primary);
      stroke-linecap: round;
      transition: stroke-dashoffset var(--dur-slow) var(--ease-out);
    }

    .label {
      position: absolute;
      font-size: var(--text-xs);
      font-weight: 700;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgressRing {
  /** Progress value from 0 to 100. */
  readonly value = input.required<number>();
  readonly size = input(48);
  readonly stroke = input(4);

  protected readonly clamped = computed(() => Math.max(0, Math.min(100, Math.round(this.value()))));
  protected readonly center = computed(() => this.size() / 2);
  protected readonly radius = computed(() => (this.size() - this.stroke()) / 2);
  protected readonly circumference = computed(() => 2 * Math.PI * this.radius());
  protected readonly dashOffset = computed(
    () => this.circumference() * (1 - this.clamped() / 100),
  );
  protected readonly viewBox = computed(() => `0 0 ${this.size()} ${this.size()}`);
}
