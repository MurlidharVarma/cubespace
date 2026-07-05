import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Badge } from '../../shared/ui/badge';
import { Card } from '../../shared/ui/card';

interface GroupCard {
  slug: string;
  name: string;
  count: number;
  blurb: string;
}

@Component({
  selector: 'cs-library-page',
  imports: [RouterLink, Badge, Card],
  template: `
    <div class="container page">
      <header>
        <h1>Algorithm library</h1>
        <p class="text-soft">
          The complete CFOP toolkit. Every case rendered in 3D — play it, scrub it, learn it.
        </p>
      </header>

      <div class="grid">
        @for (group of groups; track group.slug) {
          <a [routerLink]="['/algorithms', group.slug]">
            <cs-card [interactive]="true">
              <div class="row">
                <h3>{{ group.name }}</h3>
                <cs-badge tone="primary">{{ group.count }} cases</cs-badge>
              </div>
              <p class="text-soft">{{ group.blurb }}</p>
            </cs-card>
          </a>
        }
      </div>
    </div>
  `,
  styles: `
    .page {
      padding-block: var(--sp-6);
      display: grid;
      gap: var(--sp-5);
    }

    .grid {
      display: grid;
      gap: var(--sp-4);
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    }

    cs-card {
      height: 100%;
      display: grid;
      gap: var(--sp-2);
      align-content: start;
    }

    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--sp-3);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LibraryPage {
  protected readonly groups: GroupCard[] = [
    {
      slug: 'f2l',
      name: 'F2L',
      count: 41,
      blurb: 'First two layers — pair up corners and edges and slot them home.',
    },
    {
      slug: 'oll',
      name: 'OLL',
      count: 57,
      blurb: 'Orient the last layer — turn the whole top face yellow in one algorithm.',
    },
    {
      slug: 'pll',
      name: 'PLL',
      count: 21,
      blurb: 'Permute the last layer — the final algorithm that finishes the solve.',
    },
  ];
}
