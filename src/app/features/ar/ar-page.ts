import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { validateCube } from '../../core/cube/cubie-cube';
import { FaceletCube } from '../../core/cube/facelet-cube';
import { moveToString } from '../../core/cube/notation';
import { SolveMethod } from '../../core/cube/solvers/solve-plan';
import { Face, Move } from '../../core/cube/types';
import { CameraService } from '../../core/services/camera.service';
import { DetectionService, Region } from '../../core/services/detection.service';
import {
  Calibration,
  classifyStickers,
  medianPatch,
  Rgb,
  ScanService,
} from '../../core/services/scan.service';
import { SolveSessionService } from '../../core/services/solve-session.service';
import { getCase } from '../../data/algorithms';
import { NetEditor } from '../solve/net-editor';
import { CubeViewer3d } from '../../shared/cube-viewer/cube-viewer-3d';
import { Badge } from '../../shared/ui/badge';
import { Button } from '../../shared/ui/button';
import { Card } from '../../shared/ui/card';
import { Icon } from '../../shared/ui/icon';
import { ProgressRing } from '../../shared/ui/progress-ring';
import { ArArrow, OverlayRegion } from './ar-arrow';

type ArMode = 'intro' | 'scanning' | 'review' | 'method' | 'guiding' | 'done';

interface ScanFaceMeta {
  face: Face;
  offset: number;
  color: string;
  instruction: string;
}

/** Scan order chosen so every face maps to storage indices identically. */
const SCAN_FACES: ScanFaceMeta[] = [
  { face: 'F', offset: 18, color: 'green', instruction: 'Green center facing the camera, white on top.' },
  { face: 'R', offset: 9, color: 'red', instruction: 'Turn the cube left: red center to the camera, white stays on top.' },
  { face: 'B', offset: 45, color: 'blue', instruction: 'Keep turning: blue center to the camera, white on top.' },
  { face: 'L', offset: 36, color: 'orange', instruction: 'Once more: orange center to the camera, white on top.' },
  { face: 'U', offset: 0, color: 'white', instruction: 'Green facing you again, then tilt down: white center to the camera.' },
  { face: 'D', offset: 27, color: 'yellow', instruction: 'From green facing you, tilt up: yellow center to the camera.' },
];

const STABLE_FRAMES = 8;
const STABLE_DELTA = 26;
const MATCH_FRAMES = 5;
const MISMATCH_MS = 2600;

@Component({
  selector: 'cs-ar-page',
  imports: [
    RouterLink,
    ArArrow,
    Badge,
    Button,
    Card,
    Icon,
    NetEditor,
    ProgressRing,
    CubeViewer3d,
  ],
  templateUrl: './ar-page.html',
  styleUrl: './ar-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArPage {
  protected readonly camera = inject(CameraService);
  private readonly detection = inject(DetectionService);
  private readonly scan = inject(ScanService);
  protected readonly session = inject(SolveSessionService);
  private readonly router = inject(Router);

  private readonly displayCanvas =
    viewChild<ElementRef<HTMLCanvasElement>>('display');

  protected readonly mode = signal<ArMode>('intro');
  protected readonly faceIdx = signal(0);
  protected readonly stableCount = signal(0);
  protected readonly capturedFlash = signal(false);
  /** Live preview of the 9 sampled patches while aiming (raw camera colors). */
  protected readonly livePatches = signal<Rgb[] | null>(null);
  /** Captured patches awaiting the user's per-face confirmation. */
  protected readonly pendingFace = signal<Rgb[] | null>(null);
  protected readonly reviewFacelets = signal<number[]>([...FaceletCube.solved().facelets]);
  protected readonly reviewError = signal('');
  protected readonly overlayRegion = signal<OverlayRegion | null>(null);
  protected readonly autoAdvance = signal(true);
  protected readonly mismatch = signal(false);

  // Guidance cursor.
  protected readonly stageIdx = signal(0);
  protected readonly moveIdx = signal(0);
  protected readonly ghostState = signal(FaceletCube.solved());

  protected readonly scanFace = computed(() => SCAN_FACES[this.faceIdx()]);
  protected readonly plan = this.session.plan;
  protected readonly stage = computed(() => this.plan()?.stages[this.stageIdx()]);
  protected readonly currentMove = computed<Move | null>(() => {
    const stage = this.stage();
    return stage && this.moveIdx() < stage.moves.length
      ? stage.moves[this.moveIdx()]
      : null;
  });
  protected readonly currentMoveLabel = computed(() => {
    const m = this.currentMove();
    return m ? moveToString(m) : '';
  });
  protected readonly isRotationMove = computed(() => {
    const m = this.currentMove();
    return !!m && 'xyz'.includes(m.base);
  });
  protected readonly moveLabels = computed(
    () => this.stage()?.moves.map(moveToString) ?? [],
  );
  protected readonly stageCaseName = computed(() => {
    const ref = this.stage()?.caseRef;
    return ref ? getCase(ref)?.name : undefined;
  });
  protected readonly totalMoves = computed(
    () => this.plan()?.stages.reduce((n, s) => n + s.moves.length, 0) ?? 0,
  );
  protected readonly movesDone = computed(() => {
    const plan = this.plan();
    if (!plan) {
      return 0;
    }
    let done = 0;
    for (let i = 0; i < this.stageIdx(); i++) {
      done += plan.stages[i].moves.length;
    }
    return done + this.moveIdx();
  });
  protected readonly progress = computed(() =>
    this.totalMoves() ? (this.movesDone() / this.totalMoves()) * 100 : 0,
  );

  private samples54: (Rgb | null)[] = new Array(54).fill(null);
  private lastPatches: Rgb[] | null = null;
  private trackedRegion?: Region;
  private stopFrames?: () => void;
  private sampleCanvas?: HTMLCanvasElement;
  private calibration: Calibration | null = null;
  private matchCount = 0;
  private mismatchSince = 0;
  private frameCount = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.stopFrames?.();
      this.camera.stop();
    });
  }

  // ---- Intro / permissions ----

  protected async begin(): Promise<void> {
    const ok = await this.camera.start();
    if (!ok) {
      return; // template shows denied/unavailable states from camera.status
    }
    this.detection.reset();
    this.samples54 = new Array(54).fill(null);
    this.faceIdx.set(0);
    this.mode.set('scanning');
    this.stopFrames = this.camera.onFrame(() => this.onFrame());
  }

  // ---- Frame pipeline ----

  private onFrame(): void {
    const video = this.camera.video;
    const canvas = this.displayCanvas()?.nativeElement;
    if (!video || !canvas || !video.videoWidth) {
      return;
    }
    this.frameCount++;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (canvas.width !== vw || canvas.height !== vh) {
      canvas.width = vw;
      canvas.height = vh;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    // Track the cube anywhere in the frame; fall back to a centered box.
    if (this.frameCount % 2 === 0) {
      const detected = this.detection.detect(video);
      this.trackedRegion =
        detected && detected.confidence > 0.2
          ? this.clampRegion(detected, vw, vh)
          : undefined;
    }
    const region = this.trackedRegion ?? this.reticleRegion(vw, vh);

    // Full camera frame (no masking), with the tracking box drawn on top.
    ctx.drawImage(video, 0, 0);
    this.drawTrackingBox(ctx, region, !!this.trackedRegion);

    // Publish region for the arrow overlay (CSS pixel space).
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / vw;
    const scaleY = rect.height / vh;
    this.overlayRegion.set({
      cx: (region.x + region.width / 2) * scaleX,
      cy: (region.y + region.height / 2) * scaleY,
      size: region.width * Math.min(scaleX, scaleY),
    });

    if (this.mode() === 'scanning') {
      this.scanTick(video, region);
    } else if (this.mode() === 'guiding' && this.frameCount % 4 === 0) {
      this.verifyTick(video, region);
    }
  }

  /** Tracking box + 3x3 sampling grid, drawn straight onto the feed. */
  private drawTrackingBox(
    ctx: CanvasRenderingContext2D,
    region: Region,
    locked: boolean,
  ): void {
    const { x, y, width: w, height: h } = region;
    ctx.save();
    ctx.strokeStyle = locked ? 'rgba(34, 211, 238, 0.95)' : 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = Math.max(2, w * 0.012);
    const r = w * 0.08;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.stroke();

    ctx.setLineDash([w * 0.04, w * 0.035]);
    ctx.lineWidth = Math.max(1, w * 0.006);
    ctx.strokeStyle = locked ? 'rgba(34, 211, 238, 0.55)' : 'rgba(34, 211, 238, 0.28)';
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + (w / 3) * i, y);
      ctx.lineTo(x + (w / 3) * i, y + h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y + (h / 3) * i);
      ctx.lineTo(x + w, y + (h / 3) * i);
      ctx.stroke();
    }
    ctx.restore();
  }

  private reticleRegion(vw: number, vh: number): Region {
    const size = Math.min(vw, vh) * 0.56;
    return {
      x: (vw - size) / 2,
      y: (vh - size) / 2,
      width: size,
      height: size,
      confidence: 1,
    };
  }

  private clampRegion(r: Region, vw: number, vh: number): Region {
    const size = Math.max(60, Math.min(r.width, Math.min(vw, vh)));
    return {
      ...r,
      x: Math.max(0, Math.min(vw - size, r.x)),
      y: Math.max(0, Math.min(vh - size, r.y)),
      width: size,
      height: size,
    };
  }

  /** Sample the 9 sticker patches inside a region from the video. */
  private samplePatches(video: HTMLVideoElement, region: Region): Rgb[] {
    this.sampleCanvas ??= document.createElement('canvas');
    const S = 96;
    this.sampleCanvas.width = S;
    this.sampleCanvas.height = S;
    const ctx = this.sampleCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      return [];
    }
    ctx.drawImage(
      video,
      region.x,
      region.y,
      region.width,
      region.height,
      0,
      0,
      S,
      S,
    );
    const { data } = ctx.getImageData(0, 0, S, S);
    const patches: Rgb[] = [];
    const cell = S / 3;
    const patchSize = 14;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const x = Math.round(col * cell + cell / 2 - patchSize / 2);
        const y = Math.round(row * cell + cell / 2 - patchSize / 2);
        patches.push(medianPatch(data, S, x, y, patchSize));
      }
    }
    return patches;
  }

  // ---- Scan wizard ----
  // Deliberately manual: nothing is captured until the user taps Capture,
  // and every face must be confirmed against its color preview. (An earlier
  // auto-capture-on-stability version fired too eagerly in practice.)

  private scanTick(video: HTMLVideoElement, reticle: Region): void {
    if (this.pendingFace()) {
      return; // frozen while the user reviews the captured face
    }
    const patches = this.samplePatches(video, reticle);
    if (patches.length !== 9) {
      return;
    }
    if (this.lastPatches) {
      const stable = patches.every((p, i) => {
        const q = this.lastPatches![i];
        return (
          Math.abs(p.r - q.r) + Math.abs(p.g - q.g) + Math.abs(p.b - q.b) < STABLE_DELTA * 3
        );
      });
      this.stableCount.update((c) => (stable ? Math.min(c + 1, STABLE_FRAMES) : 0));
    }
    this.lastPatches = patches;
    if (this.frameCount % 3 === 0) {
      this.livePatches.set(patches);
    }
  }

  /** True once the picture has held still long enough to trust a capture. */
  protected readonly steady = computed(() => this.stableCount() >= STABLE_FRAMES);

  protected captureNow(): void {
    if (this.lastPatches?.length === 9) {
      this.pendingFace.set([...this.lastPatches]);
      this.capturedFlash.set(true);
      setTimeout(() => this.capturedFlash.set(false), 350);
      navigator.vibrate?.(60);
    }
  }

  protected retakeFace(): void {
    this.pendingFace.set(null);
    this.stableCount.set(0);
  }

  protected confirmFace(): void {
    const patches = this.pendingFace();
    if (!patches) {
      return;
    }
    const meta = this.scanFace();
    for (let i = 0; i < 9; i++) {
      this.samples54[meta.offset + i] = patches[i];
    }
    this.pendingFace.set(null);
    this.stableCount.set(0);
    this.lastPatches = null;
    navigator.vibrate?.(40);

    if (this.faceIdx() < SCAN_FACES.length - 1) {
      this.faceIdx.update((i) => i + 1);
    } else {
      this.finishScan();
    }
  }

  /** CSS color string for preview swatches. */
  protected swatch(p: Rgb): string {
    return `rgb(${p.r} ${p.g} ${p.b})`;
  }

  private finishScan(): void {
    const samples = this.samples54 as Rgb[];
    const { labels } = classifyStickers(samples, [4, 13, 22, 31, 40, 49]);
    this.scan.saveCalibration(samples, labels);
    this.calibration = this.scan.loadCalibration();
    this.reviewFacelets.set(labels);

    const validation = validateCube(FaceletCube.fromFacelets(labels));
    if (validation.ok) {
      this.reviewError.set('');
    } else {
      this.reviewError.set(
        `${validation.reason}. The scan may have misread a sticker — tap any that look wrong.`,
      );
    }
    this.mode.set('review');
  }

  protected readonly reviewValidation = computed(() => {
    try {
      return validateCube(FaceletCube.fromFacelets(this.reviewFacelets()));
    } catch (e) {
      return { ok: false, reason: (e as Error).message };
    }
  });

  protected rescan(): void {
    this.detection.reset();
    this.samples54 = new Array(54).fill(null);
    this.faceIdx.set(0);
    this.stableCount.set(0);
    this.pendingFace.set(null);
    this.livePatches.set(null);
    this.lastPatches = null;
    this.mode.set('scanning');
  }

  protected confirmScan(): void {
    if (!this.reviewValidation().ok) {
      return;
    }
    this.session.enteredCube.set(FaceletCube.fromFacelets(this.reviewFacelets()));
    this.mode.set('method');
  }

  // ---- Method & guidance ----

  protected startGuidance(method: SolveMethod): void {
    try {
      this.session.method.set(method);
      const plan = this.session.buildPlan();
      this.stageIdx.set(0);
      this.moveIdx.set(0);
      this.ghostState.set(plan.start);
      this.matchCount = 0;
      this.mismatchSince = 0;
      this.mismatch.set(false);
      this.mode.set('guiding');
    } catch (e) {
      this.reviewError.set(
        `Could not build a solution: ${(e as Error).message}. Check the colors below.`,
      );
      this.mode.set('review');
    }
  }

  private verifyTick(video: HTMLVideoElement, region: Region): void {
    if (!this.autoAdvance() || !this.calibration || !this.currentMove()) {
      return;
    }
    const stage = this.stage();
    if (!stage) {
      return;
    }
    const patches = this.samplePatches(video, region);
    if (patches.length !== 9) {
      return;
    }
    const labels = this.scan.classifyWithCalibration(patches, this.calibration);
    const expected = stage.checkpoints[this.moveIdx()];
    // The user holds white down / green front, so the camera-facing side is
    // the F face of the plan frame: facelets 18..26.
    const expectedFront = Array.from({ length: 9 }, (_, i) => expected.facelets[18 + i]);
    const matches = labels.every((l, i) => l === expectedFront[i]);

    if (matches) {
      this.matchCount++;
      this.mismatchSince = 0;
      this.mismatch.set(false);
      if (this.matchCount >= MATCH_FRAMES) {
        this.advance();
      }
      return;
    }
    this.matchCount = 0;
    // Also tolerate the pre-move state (user hasn't turned yet).
    const preState =
      this.moveIdx() === 0
        ? this.stageStart()
        : stage.checkpoints[this.moveIdx() - 1];
    const preFront = Array.from({ length: 9 }, (_, i) => preState.facelets[18 + i]);
    const stillPre = labels.every((l, i) => l === preFront[i]);
    if (stillPre) {
      this.mismatchSince = 0;
      this.mismatch.set(false);
      return;
    }
    const now = performance.now();
    if (!this.mismatchSince) {
      this.mismatchSince = now;
    } else if (now - this.mismatchSince > MISMATCH_MS) {
      this.mismatch.set(true);
    }
  }

  private stageStart(): FaceletCube {
    const plan = this.plan();
    if (!plan) {
      return FaceletCube.solved();
    }
    let cube = plan.start;
    for (let i = 0; i < this.stageIdx(); i++) {
      cube = plan.stages[i].checkpoints.at(-1) ?? cube;
    }
    return cube;
  }

  protected advance(): void {
    const plan = this.plan();
    const stage = this.stage();
    if (!plan || !stage) {
      return;
    }
    this.matchCount = 0;
    this.mismatchSince = 0;
    this.mismatch.set(false);
    navigator.vibrate?.(40);

    if (this.moveIdx() < stage.moves.length) {
      const done = this.moveIdx();
      this.ghostState.set(stage.checkpoints[done]);
      this.moveIdx.set(done + 1);
    }
    if (this.moveIdx() >= stage.moves.length) {
      if (this.stageIdx() < plan.stages.length - 1) {
        this.stageIdx.update((i) => i + 1);
        this.moveIdx.set(0);
      } else {
        this.mode.set('done');
        this.stopFrames?.();
        this.camera.stop();
      }
    }
  }

  protected undo(): void {
    const stage = this.stage();
    if (!stage) {
      return;
    }
    this.mismatch.set(false);
    this.mismatchSince = 0;
    this.matchCount = 0;
    if (this.moveIdx() > 0) {
      const i = this.moveIdx() - 1;
      this.moveIdx.set(i);
      this.ghostState.set(i === 0 ? this.stageStart() : stage.checkpoints[i - 1]);
    } else if (this.stageIdx() > 0) {
      this.stageIdx.update((s) => s - 1);
      const prev = this.plan()!.stages[this.stageIdx()];
      this.moveIdx.set(Math.max(0, prev.moves.length - 1));
      this.ghostState.set(
        prev.moves.length > 1
          ? prev.checkpoints[prev.moves.length - 2]
          : this.stageStart(),
      );
    }
  }

  protected toggleAuto(): void {
    this.autoAdvance.update((v) => !v);
    this.matchCount = 0;
    this.mismatch.set(false);
  }

  protected finish(): void {
    this.session.reset();
    void this.router.navigate(['/']);
  }
}
