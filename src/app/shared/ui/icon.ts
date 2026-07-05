import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * Stroke-based 24x24 icon set. Icons are simple path lists so the whole set
 * stays inline (no sprite requests — important for the offline PWA).
 */
const ICONS = {
  home: ['M3 10.75 12 3l9 7.75', 'M5.5 9.5V21h13V9.5'],
  learn: [
    'M12 6.5C10.5 5 8.5 4.5 6 4.5H3V19h3c2.5 0 4.5.5 6 2 1.5-1.5 3.5-2 6-2h3V4.5h-3c-2.5 0-4.5.5-6 2Z',
    'M12 6.5V21',
  ],
  grid: ['M4 4h7v7H4Z', 'M13 4h7v7h-7Z', 'M4 13h7v7H4Z', 'M13 13h7v7h-7Z'],
  cube: ['M21 16.5v-9L12 2.5l-9 5v9l9 5 9-5Z', 'M3.3 7.8 12 12.5l8.7-4.7', 'M12 12.5V21.5'],
  camera: [
    'M4 7.5h3l2-2.5h6l2 2.5h3a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1Z',
    'M12 16.75a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5Z',
  ],
  settings: [
    'M4 8h9',
    'M17 8h3',
    'M4 16h3',
    'M11 16h9',
    'M15 5.75A2.25 2.25 0 1 0 15 10.25 2.25 2.25 0 0 0 15 5.75Z',
    'M9 13.75A2.25 2.25 0 1 0 9 18.25 2.25 2.25 0 0 0 9 13.75Z',
  ],
  'chevron-right': ['m9 5 7 7-7 7'],
  'chevron-left': ['m15 5-7 7 7 7'],
  'arrow-left': ['M20 12H4', 'm10 6-6 6 6 6'],
  play: ['M7.5 4.75v14.5L19.5 12Z'],
  pause: ['M6.5 5h3.5v14H6.5Z', 'M14 5h3.5v14H14Z'],
  heart: [
    'M12 20.5C7 16.5 3.5 13.3 3.5 9.6 3.5 7 5.6 5 8.1 5c1.6 0 3.1.8 3.9 2.1C12.8 5.8 14.3 5 15.9 5c2.5 0 4.6 2 4.6 4.6 0 3.7-3.5 6.9-8.5 10.9Z',
  ],
  check: ['m5 12.5 4.5 4.5L19 7.5'],
  close: ['M6 6l12 12', 'M18 6 6 18'],
  search: ['M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15Z', 'M16 16l5 5'],
  sparkle: ['M12 3v4M12 17v4M3 12h4M17 12h4', 'M12 8.5 13.2 10.8 15.5 12 13.2 13.2 12 15.5 10.8 13.2 8.5 12 10.8 10.8Z'],
} satisfies Record<string, string[]>;

export type IconName = keyof typeof ICONS;

@Component({
  selector: 'cs-icon',
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.9"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      @for (d of paths(); track $index) {
        <path [attr.d]="d" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      line-height: 0;
      flex-shrink: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input(24);

  protected readonly paths = computed<string[]>(() => ICONS[this.name()] ?? []);
}
