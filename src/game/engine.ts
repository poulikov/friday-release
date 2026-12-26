export type FrameCallback = (dt: number, elapsed: number) => void;

export class GameLoop {
  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private running = false;
  private cb: FrameCallback;
  private readonly fixedStep = 1 / 60;

  constructor(cb: FrameCallback) {
    this.cb = cb;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      if (!this.running) return;
      // Always schedule the next frame first so a transient callback error can never freeze the loop.
      this.rafId = requestAnimationFrame(tick);
      try {
        const rawDt = (now - this.lastTime) / 1000;
        this.lastTime = now;
        // Clamp delta to avoid spiral of death after tab switch
        const dt = Math.min(rawDt, 0.1);
        this.elapsed += dt;
        // Fixed-ish substeps for deterministic movement/collisions
        let remaining = dt;
        let steps = 0;
        while (remaining > 0.0001 && steps < 6) {
          const step = Math.min(remaining, this.fixedStep);
          this.cb(step, this.elapsed);
          remaining -= step;
          steps++;
        }
      } catch (err) {
        this.lastTime = now;
        console.error('[game-loop] frame error recovered:', err);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }
}

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
