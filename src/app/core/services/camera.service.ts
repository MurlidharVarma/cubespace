import { DestroyRef, inject, Injectable, signal } from '@angular/core';

export type CameraStatus = 'idle' | 'starting' | 'active' | 'denied' | 'unavailable';

/**
 * Camera lifecycle. The <video> element is created here and NEVER attached
 * to the DOM — raw frames exist only as an off-screen source for the
 * privacy compositor, which draws nothing but the cube region.
 */
@Injectable({ providedIn: 'root' })
export class CameraService {
  readonly status = signal<CameraStatus>('idle');
  readonly torchAvailable = signal(false);
  readonly torchOn = signal(false);

  private stream?: MediaStream;
  private videoElement?: HTMLVideoElement;
  private frameCallbackId = 0;
  private rafId = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stop();
      }
    });
  }

  get video(): HTMLVideoElement | undefined {
    return this.videoElement;
  }

  async start(): Promise<boolean> {
    if (this.status() === 'active') {
      return true;
    }
    // Dev/test hook: ?mock-camera renders a synthetic cube feed so the whole
    // scan flow can be exercised without camera hardware.
    if (new URLSearchParams(location.search).has('mock-camera')) {
      this.stream = this.createMockStream();
    } else if (!navigator.mediaDevices?.getUserMedia) {
      this.status.set('unavailable');
      return false;
    } else {
      this.status.set('starting');
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch {
        this.status.set('denied');
        return false;
      }
    }

    const video = document.createElement('video');
    video.playsInline = true;
    video.muted = true;
    video.srcObject = this.stream;
    await video.play();
    this.videoElement = video;

    const track = this.stream.getVideoTracks()[0];
    const capabilities = track.getCapabilities?.() as { torch?: boolean } | undefined;
    this.torchAvailable.set(!!capabilities?.torch);

    this.status.set('active');
    return true;
  }

  /** Register a per-frame callback; returns an unsubscribe function. */
  onFrame(callback: () => void): () => void {
    const video = this.videoElement;
    if (!video) {
      return () => undefined;
    }
    let stopped = false;
    let lastServiced = 0;
    const serviced = () => {
      lastServiced = Date.now();
      callback();
    };
    // Heartbeat: keeps frames flowing if the video callback stalls (some
    // browsers pause rVFC/rAF aggressively, e.g. hidden or embedded tabs).
    const heartbeat = setInterval(() => {
      if (!stopped && this.videoElement && Date.now() - lastServiced > 500) {
        serviced();
      }
    }, 400);

    if ('requestVideoFrameCallback' in video) {
      const pump = () => {
        if (stopped || !this.videoElement) {
          return;
        }
        serviced();
        this.frameCallbackId = video.requestVideoFrameCallback(pump);
      };
      this.frameCallbackId = video.requestVideoFrameCallback(pump);
      return () => {
        stopped = true;
        clearInterval(heartbeat);
        video.cancelVideoFrameCallback(this.frameCallbackId);
      };
    }
    const pump = () => {
      if (stopped || !this.videoElement) {
        return;
      }
      serviced();
      this.rafId = requestAnimationFrame(pump);
    };
    this.rafId = requestAnimationFrame(pump);
    return () => {
      stopped = true;
      clearInterval(heartbeat);
      cancelAnimationFrame(this.rafId);
    };
  }

  async toggleTorch(): Promise<void> {
    const track = this.stream?.getVideoTracks()[0];
    if (!track || !this.torchAvailable()) {
      return;
    }
    const next = !this.torchOn();
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      this.torchOn.set(next);
    } catch {
      // Torch not actually controllable; ignore.
    }
  }

  stop(): void {
    if (this.mockTimer) {
      clearInterval(this.mockTimer);
      this.mockTimer = undefined;
    }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = undefined;
    this.videoElement = undefined;
    this.torchOn.set(false);
    if (this.status() === 'active' || this.status() === 'starting') {
      this.status.set('idle');
    }
  }

  private mockTimer?: ReturnType<typeof setInterval>;

  /** Synthetic feed: noisy room backdrop with a colorful cube face drifting. */
  private createMockStream(): MediaStream {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d')!;
    const stickers = ['#f5f6f7', '#dc422f', '#009b48', '#ffd500', '#ff7a00', '#0a55c4'];
    let t = 0;
    this.mockTimer = setInterval(() => {
      t += 0.03;
      ctx.fillStyle = '#3b3630';
      ctx.fillRect(0, 0, 640, 480);
      ctx.fillStyle = '#4a443c';
      ctx.fillRect(0, 300, 640, 180);
      const size = 180;
      const x = 230 + Math.sin(t) * 40;
      const y = 150 + Math.cos(t * 0.7) * 25;
      ctx.fillStyle = '#10121a';
      ctx.fillRect(x - 8, y - 8, size + 16, size + 16);
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          ctx.fillStyle = stickers[(row * 3 + col + Math.floor(t / 4)) % 6];
          const cell = size / 3;
          ctx.fillRect(x + col * cell + 3, y + row * cell + 3, cell - 6, cell - 6);
        }
      }
    }, 66);
    return canvas.captureStream(15);
  }
}
