import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Button } from '../ui/button';

@Component({
  selector: 'cs-not-found-page',
  imports: [RouterLink, Button],
  template: `
    <div class="container page">
      <h1>404</h1>
      <p class="text-soft">This page got scrambled — and this one we can’t solve.</p>
      <a routerLink="/" csButton variant="primary">Back to home</a>
    </div>
  `,
  styles: `
    .page {
      min-height: 60dvh;
      display: grid;
      place-content: center;
      justify-items: center;
      gap: var(--sp-4);
      text-align: center;
    }

    h1 {
      font-size: var(--text-hero);
      background: var(--cs-gradient-brand);
      background-clip: text;
      -webkit-background-clip: text;
      color: transparent;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundPage {}
