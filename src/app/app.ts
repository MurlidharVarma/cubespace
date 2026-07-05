import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';

import { Icon, IconName } from './shared/ui/icon';
import { Button } from './shared/ui/button';

interface NavItem {
  path: string;
  label: string;
  icon: IconName;
  exact: boolean;
}

@Component({
  selector: 'cs-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Button],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly navItems: NavItem[] = [
    { path: '/', label: 'Home', icon: 'home', exact: true },
    { path: '/learn', label: 'Learn', icon: 'learn', exact: false },
    { path: '/algorithms', label: 'Algorithms', icon: 'grid', exact: false },
    { path: '/solve', label: 'Solve', icon: 'cube', exact: false },
    { path: '/ar', label: 'AR Solve', icon: 'camera', exact: false },
  ];

  protected readonly updateReady = signal(false);

  constructor() {
    const updates = inject(SwUpdate, { optional: true });
    if (updates?.isEnabled) {
      updates.versionUpdates.subscribe((event) => {
        if ((event as VersionReadyEvent).type === 'VERSION_READY') {
          this.updateReady.set(true);
        }
      });
    }
  }

  protected reloadForUpdate(): void {
    location.reload();
  }
}
