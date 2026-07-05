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
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { FaceletCube, getLayout, resolveMove } from '../../core/cube/facelet-cube';
import { FACE_AXIS, FACE_SIGN, Move } from '../../core/cube/types';

/** Sticker colors (URFDLB order) — keep in sync with the --cube-* CSS tokens. */
const STICKER_COLORS = ['#f5f6f7', '#dc422f', '#009b48', '#ffd500', '#ff7a00', '#0a55c4'];
const BODY_COLOR = '#10121a';
const CUBIE_SIZE = 1;
const GAP = 0.06;
/** World distance between neighboring cubie centers; lattice step is 2. */
const LATTICE_SCALE = (CUBIE_SIZE + GAP) / 2;

const AXIS_INDEX = { x: 0, y: 1, z: 2 } as const;

interface ActiveAnimation {
  axis: 'x' | 'y' | 'z';
  targetAngle: number;
  startTime: number;
  duration: number;
  nextCube: FaceletCube;
  resolve: () => void;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function roundedRectGeometry(size: number, radius: number): THREE.ShapeGeometry {
  const half = size / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-half + radius, -half);
  shape.lineTo(half - radius, -half);
  shape.quadraticCurveTo(half, -half, half, -half + radius);
  shape.lineTo(half, half - radius);
  shape.quadraticCurveTo(half, half, half - radius, half);
  shape.lineTo(-half + radius, half);
  shape.quadraticCurveTo(-half, half, -half, half - radius);
  shape.lineTo(-half, -half + radius);
  shape.quadraticCurveTo(-half, -half, -half + radius, -half);
  return new THREE.ShapeGeometry(shape, 6);
}

/**
 * Reusable Three.js cube renderer. The cube state is the single source of
 * truth: cubies never move permanently — a layer turn animates a transient
 * rotation group, then all transforms reset and sticker colors repaint from
 * the model. Visual state therefore can never drift from the engine state.
 */
@Component({
  selector: 'cs-cube-viewer',
  template: '<canvas #canvas></canvas>',
  styles: `
    :host {
      display: block;
      width: 100%;
      height: 100%;
      min-height: 220px;
    }

    canvas {
      width: 100% !important;
      height: 100% !important;
      touch-action: pan-y;
      outline: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CubeViewer3d {
  readonly cube = input.required<FaceletCube>();
  readonly autoRotate = input(false);
  readonly interactive = input(true);

  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly host = inject(ElementRef<HTMLElement>);

  private renderer?: THREE.WebGLRenderer;
  private scene?: THREE.Scene;
  private camera?: THREE.PerspectiveCamera;
  private controls?: OrbitControls;
  private cubeRoot?: THREE.Group;
  private rotationGroup?: THREE.Group;
  private stickerMaterials: THREE.MeshStandardMaterial[] = [];
  /** Cubie group + home position, keyed by lattice coords. */
  private cubies: { group: THREE.Group; lattice: number[]; home: THREE.Vector3 }[] = [];
  private size = 0;
  private rafId = 0;
  private resizeObserver?: ResizeObserver;
  private activeAnimation?: ActiveAnimation;
  private readonly reducedMotion =
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor() {
    afterNextRender(() => {
      this.initScene(this.cube());
      this.startLoop();
    });

    effect(() => {
      const cube = this.cube();
      if (!this.scene) {
        return;
      }
      if (cube.size !== this.size) {
        this.rebuild(cube);
      } else if (!this.activeAnimation) {
        this.paint(cube);
      }
    });

    effect(() => {
      if (this.controls) {
        this.controls.enabled = this.interactive();
        this.controls.autoRotate = this.autoRotate();
      }
    });

    inject(DestroyRef).onDestroy(() => this.dispose());
  }

  /**
   * Animate `move`, then atomically reset transforms and repaint to
   * `nextCube` (which must equal current state with `move` applied).
   */
  animateMove(move: Move, nextCube: FaceletCube, durationMs: number): Promise<void> {
    if (!this.scene || !this.rotationGroup || this.reducedMotion || durationMs <= 0) {
      this.paint(nextCube);
      return Promise.resolve();
    }
    if (this.activeAnimation) {
      this.finishAnimation();
    }

    const n = this.size;
    const { face, depths } = resolveMove(move, n);
    const axis = FACE_AXIS[face];
    const axisIdx = AXIS_INDEX[axis];
    const layerCoords = new Set(depths.map((d) => FACE_SIGN[face] * (n - 1 - 2 * d)));

    const rotationGroup = this.rotationGroup;
    rotationGroup.rotation.set(0, 0, 0);
    for (const cubie of this.cubies) {
      if (layerCoords.has(cubie.lattice[axisIdx])) {
        rotationGroup.add(cubie.group);
      }
    }

    return new Promise((resolve) => {
      this.activeAnimation = {
        axis,
        targetAngle: -(Math.PI / 2) * move.turns * FACE_SIGN[face],
        startTime: performance.now(),
        duration: durationMs * (move.turns === 2 ? 1.4 : 1),
        nextCube,
        resolve,
      };
    });
  }

  private initScene(cube: FaceletCube): void {
    const canvas = this.canvasRef().nativeElement;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3f5c, 2.1));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(5, 8, 6);
    this.scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.6);
    fillLight.position.set(-6, -3, -5);
    this.scene.add(fillLight);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enablePan = false;
    this.controls.enableZoom = false;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.autoRotateSpeed = 1.6;
    this.controls.enabled = this.interactive();
    this.controls.autoRotate = this.autoRotate();

    this.rebuild(cube);

    this.resizeObserver = new ResizeObserver(() => this.onResize());
    this.resizeObserver.observe(this.host.nativeElement);
    this.onResize();
  }

  private rebuild(cube: FaceletCube): void {
    if (!this.scene || !this.camera) {
      return;
    }
    if (this.cubeRoot) {
      this.scene.remove(this.cubeRoot);
      this.disposeCubeMeshes();
    }

    const n = cube.size;
    this.size = n;
    this.cubeRoot = new THREE.Group();
    this.rotationGroup = new THREE.Group();
    this.cubeRoot.add(this.rotationGroup);
    this.scene.add(this.cubeRoot);

    const bodyGeometry = new RoundedBoxGeometry(CUBIE_SIZE, CUBIE_SIZE, CUBIE_SIZE, 3, 0.09);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: BODY_COLOR,
      roughness: 0.4,
      metalness: 0.1,
    });
    const stickerGeometry = roundedRectGeometry(CUBIE_SIZE * 0.86, CUBIE_SIZE * 0.12);

    const layout = getLayout(n);
    const cubieMap = new Map<string, THREE.Group>();
    this.cubies = [];
    this.stickerMaterials = new Array(layout.stickers.length);

    for (let i = 0; i < layout.stickers.length; i++) {
      const sticker = layout.stickers[i];
      const cubieKey = sticker.cubie.join(',');
      let group = cubieMap.get(cubieKey);
      if (!group) {
        group = new THREE.Group();
        const home = new THREE.Vector3(
          sticker.cubie[0] * LATTICE_SCALE,
          sticker.cubie[1] * LATTICE_SCALE,
          sticker.cubie[2] * LATTICE_SCALE,
        );
        group.position.copy(home);
        group.add(new THREE.Mesh(bodyGeometry, bodyMaterial));
        this.cubeRoot.add(group);
        cubieMap.set(cubieKey, group);
        this.cubies.push({ group, lattice: [...sticker.cubie], home });
      }

      const material = new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.05 });
      this.stickerMaterials[i] = material;
      const mesh = new THREE.Mesh(stickerGeometry, material);
      const normal = new THREE.Vector3(...sticker.normal);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      mesh.position.copy(normal.multiplyScalar(CUBIE_SIZE / 2 + 0.004));
      group.add(mesh);
    }

    const distance = 3.05 * n * (CUBIE_SIZE + GAP);
    this.camera.position.set(0.72, 0.62, 1).normalize().multiplyScalar(distance);
    this.camera.lookAt(0, 0, 0);

    this.paint(cube);
  }

  private paint(cube: FaceletCube): void {
    for (let i = 0; i < this.stickerMaterials.length; i++) {
      this.stickerMaterials[i]?.color.set(STICKER_COLORS[cube.facelets[i]]);
    }
  }

  private startLoop(): void {
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      this.controls?.update();
      this.updateAnimation();
      if (this.renderer && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
      }
    };
    tick();
  }

  private updateAnimation(): void {
    const anim = this.activeAnimation;
    if (!anim || !this.rotationGroup) {
      return;
    }
    const progress = Math.min(1, (performance.now() - anim.startTime) / anim.duration);
    this.rotationGroup.rotation[anim.axis] = anim.targetAngle * easeInOutCubic(progress);
    if (progress >= 1) {
      this.finishAnimation();
    }
  }

  /** Snap: reset every cubie to its home slot and repaint from the model. */
  private finishAnimation(): void {
    const anim = this.activeAnimation;
    if (!anim || !this.rotationGroup || !this.cubeRoot) {
      return;
    }
    this.activeAnimation = undefined;
    for (const cubie of [...this.rotationGroup.children]) {
      this.cubeRoot.add(cubie);
    }
    for (const cubie of this.cubies) {
      cubie.group.position.copy(cubie.home);
      cubie.group.quaternion.identity();
    }
    this.rotationGroup.rotation.set(0, 0, 0);
    this.paint(anim.nextCube);
    anim.resolve();
  }

  private onResize(): void {
    if (!this.renderer || !this.camera) {
      return;
    }
    const { clientWidth, clientHeight } = this.host.nativeElement;
    const width = Math.max(1, clientWidth);
    const height = Math.max(1, clientHeight);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private disposeCubeMeshes(): void {
    for (const material of this.stickerMaterials) {
      material?.dispose();
    }
    this.stickerMaterials = [];
    this.cubies = [];
  }

  private dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    this.controls?.dispose();
    this.disposeCubeMeshes();
    this.renderer?.dispose();
  }
}
