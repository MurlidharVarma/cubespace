import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { FaceletCube } from '../../core/cube/facelet-cube';
import { Badge } from '../../shared/ui/badge';
import { Button } from '../../shared/ui/button';
import { Card } from '../../shared/ui/card';
import { Icon } from '../../shared/ui/icon';
import { CubeViewer3d } from '../../shared/cube-viewer/cube-viewer-3d';

@Component({
  selector: 'cs-home-page',
  imports: [RouterLink, Badge, Button, Card, Icon, CubeViewer3d],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  protected readonly solvedCube = FaceletCube.solved();
}
