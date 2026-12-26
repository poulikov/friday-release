/**
 * engine.ts — fixed-timestep game loop (decoupled from frame rate) + pooled frame state.
 * All gameplay logic advances at a fixed step in update(dt); rendering runs with interpolation in render(alpha).
 */

export interface GameLoopHooks {
  /** Fixed-step logic update. dt is always STEP (seconds). */
  update: (dt: number) => void;
  /** Render. alpha ∈ [0,1) is the interpolation factor between the previous and current step. */
  render: (alpha: number) => void;
}

export class GameLoop {
  /** Fixed step: 60Hz. */
  static readonly STEP = 1 / 60;
  private static readonly MAX_FRAME = 0.25; // never catch up more than 250ms after a stall, to prevent the spiral of death

  private acc = 0;
  private last = 0;
  private raf = 0;
  private running = false;

  constructor(private hooks: GameLoopHooks) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const frame = (now: number) => {
      if (!this.running) return;
      // Schedule the next frame BEFORE running callbacks so a single bad frame can never freeze the game.
      this.raf = requestAnimationFrame(frame);
      try {
        let delta = (now - this.last) / 1000;
        this.last = now;
        if (delta > GameLoop.MAX_FRAME) delta = GameLoop.MAX_FRAME;
        this.acc += delta;
        while (this.acc >= GameLoop.STEP) {
          this.hooks.update(GameLoop.STEP);
          this.acc -= GameLoop.STEP;
        }
        this.hooks.render(this.acc / GameLoop.STEP);
      } catch (err) {
        // Reset accumulator so a bad tick cannot spiral, keep loop alive for recovery/UI.
        this.acc = 0;
        this.last = now;
        console.error('Game loop recovered from frame error:', err);
      }
    };
    this.raf = requestAnimationFrame(frame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }
}