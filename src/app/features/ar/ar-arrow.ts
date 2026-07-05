import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import * as THREE from 'three';

import { FACE_AXIS, FACE_SIGN, Move } from '../../core/cube/types';

export interface OverlayRegion {
  /** Center and size in CSS pixels of the overlay element. */
  cx: number;
  cy: number;
  size: number;
}

const ARROW_COLOR = 0x22d3ee;

/** Map slice/rotation bases to a representative face for arrow placement. */
const BASE_FACE: Record<string, { face: 'U' | 'R' | 'F' | 'D' | 'L' | 'B'; offset: number }> = {
  U: { face: 'U', offset: 0.62 },
  D: { face: 'D', offset: 0.62 },
  R: { face: 'R', offset: 0.62 },
  L: { face: 'L', offset: 0.62 },
  F: { face: 'F', offset: 0.3 },
  B: { face: 'B', offset: 0.55 },
  M: { face: 'L', offset: 0 },
  E: { face: 'D', offset: 0 },
  S: { face: 'F', offset: 0 },
  x: { face: 'R', offset: 0 },
  y: { face: 'U', offset: 0 },
  z: { face: 'F', offset: 0 },
};

/**
 * Transparent Three.js layer that draws a curved 3D arrow around the
 * detected cube region, indicating the face and direction of the next turn.
 */
@Component({
  selector: 'cs-ar-arrow',
  template: '<canvas #canvas></canvas>',
  styles: `
    :host {
      position: absolute;
      inset: 0;
      pointer-events: none;
      display: block;
    }

    canvas {
      width: 100% !important;
      height: 100% !important;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArArrow {
  /** The move to visualize, or null to hide. */
  readonly move = input.required<Move | null>();
  readonly region = input.required<OverlayRegion | null>();

  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly host = inject(ElementRef<HTMLElement>);

  private renderer?: THREE.WebGLRenderer;
  private scene?: THREE.Scene;
  private camera?: THREE.OrthographicCamera;
  private arrowGroup?: THREE.Group;
  private rafId = 0;
  private resizeObserver?: ResizeObserver;
  private currentKey = '';

  constructor() {
    afterNextRender(() => {
      this.init();
      this.loop();
    });
    effect(() => {
      const move = this.move();
      const key = move ? `${move.base}${move.turns}` : '';
      if (key !== this.currentKey) {
        this.currentKey = key;
        this.rebuildArrow(move);
      }
      this.position();
    });
    inject(DestroyRef).onDestroy(() => {
      cancelAnimationFrame(this.rafId);
      this.resizeObserver?.disconnect();
      this.renderer?.dispose();
    });
  }

  private init(): void {
    const canvas = this.canvasRef().nativeElement;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10);
    // Slight isometric tilt so out-of-plane arcs read as 3D.
    this.resizeObserver = new ResizeObserver(() => this.onResize());
    this.resizeObserver.observe(this.host.nativeElement);
    this.onResize();
  }

  private onResize(): void {
    const { clientWidth, clientHeight } = this.host.nativeElement;
    if (!this.renderer || !this.camera || !clientWidth) {
      return;
    }
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.camera.left = 0;
    this.camera.right = clientWidth;
    this.camera.top = 0;
    this.camera.bottom = clientHeight;
    this.camera.updateProjectionMatrix();
    this.position();
  }

  private rebuildArrow(move: Move | null): void {
    if (!this.scene) {
      return;
    }
    if (this.arrowGroup) {
      this.scene.remove(this.arrowGroup);
      this.arrowGroup.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      this.arrowGroup = undefined;
    }
    if (!move) {
      return;
    }

    const { face, offset } = BASE_FACE[move.base] ?? BASE_FACE['F'];
    const prime = move.turns === 3;
    const double = move.turns === 2;

    const group = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({
      color: ARROW_COLOR,
      transparent: true,
      opacity: move.base === 'B' ? 0.55 : 0.92,
      depthTest: false,
    });

    // Arc in the XY plane (unit radius), then orient the group per face.
    const arcSpan = double ? Math.PI * 1.5 : Math.PI * 1.05;
    const start = -arcSpan / 2;
    const points: THREE.Vector3[] = [];
    const segments = 48;
    for (let i = 0; i <= segments; i++) {
      const t = start + (arcSpan * i) / segments;
      points.push(new THREE.Vector3(Math.cos(t), Math.sin(t), 0));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.045, 8), material);
    group.add(tube);

    const addHead = (t: number, flip: boolean) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 12), material);
      const angle = start + arcSpan * t;
      cone.position.set(Math.cos(angle), Math.sin(angle), 0);
      // Tangent direction of the arc (counter-clockwise param).
      const tangent = new THREE.Vector3(-Math.sin(angle), Math.cos(angle), 0);
      if (flip) {
        tangent.negate();
      }
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      group.add(cone);
    };
    // Clockwise turns run along decreasing angle (screen-space CW).
    addHead(prime ? 1 : 0, !prime);
    if (double) {
      addHead(prime ? 0.55 : 0.45, !prime);
    }

    // Orient: the arc's plane normal (+z) should point along the face axis.
    const axis = FACE_AXIS[face];
    const sign = FACE_SIGN[face];
    const normal = new THREE.Vector3(
      axis === 'x' ? sign : 0,
      axis === 'y' ? sign : 0,
      axis === 'z' ? sign : 0,
    );
    // Screen frame: +x right, +y down (ortho with top=0), +z toward viewer.
    // Cube frame mapping for the overlay: R=+x(screen right), U=-y(screen up), F=+z.
    const screenNormal = new THREE.Vector3(normal.x, -normal.y, normal.z);
    group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), screenNormal);

    // Push the arc toward its face edge.
    group.position.copy(screenNormal.clone().multiplyScalar(offset));
    group.userData['baseOffset'] = group.position.clone();

    this.arrowGroup = group;
    this.scene.add(group);
    this.position();
  }

  private position(): void {
    const region = this.region();
    if (!this.arrowGroup || !region) {
      return;
    }
    const scale = region.size * 0.52;
    this.arrowGroup.scale.setScalar(scale);
    const base = this.arrowGroup.userData['baseOffset'] as THREE.Vector3;
    this.arrowGroup.position.set(
      region.cx + base.x * scale,
      region.cy + base.y * scale,
      base.z * scale,
    );
  }

  private loop(): void {
    const tick = (time: number) => {
      this.rafId = requestAnimationFrame(tick);
      if (this.arrowGroup) {
        // Gentle pulse so the arrow reads as "do this now".
        const pulse = 1 + Math.sin(time / 280) * 0.05;
        const region = this.region();
        if (region) {
          this.arrowGroup.scale.setScalar(region.size * 0.52 * pulse);
        }
      }
      if (this.renderer && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }
}
