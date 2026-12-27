/**
 * Input: WASD / arrows (W = forward = +moveZ, applied to world -Z), mouse aim on
 * the arena plane, plus virtual joystick and action buttons for touch screens.
 */

const INPUT_CONFIG = { MOUSE_SENS_X: 0.0026 } as const;

const KEYMAP: Record<string, ['x' | 'z', 1 | -1]> = {
  KeyW: ['z', 1],
  ArrowUp: ['z', 1],
  KeyS: ['z', -1],
  ArrowDown: ['z', -1],
  KeyA: ['x', -1],
  ArrowLeft: ['x', -1],
  KeyD: ['x', 1],
  ArrowRight: ['x', 1],
};

const UI_CONTROL_SELECTOR =
  'button, a[href], input, textarea, select, [role="button"], [role="dialog"], [tabindex]:not([tabindex="-1"])';

function focusedUiControl(): HTMLElement | null {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return null;
  if (el === document.body || el === document.documentElement) return null;
  if (el instanceof HTMLCanvasElement) return null;
  return el.closest(UI_CONTROL_SELECTOR) instanceof HTMLElement ? el : null;
}

function isGameStartControl(el: HTMLElement | null): boolean {
  return !!el?.closest('[data-game-start]');
}

function isNavOrActivateKey(code: string): boolean {
  return code === 'Tab' || code === 'Space' || code === 'Enter' || code.startsWith('Arrow');
}

export class Input {
  moveX = 0;
  moveZ = 0;
  mouseX = 0;
  mouseY = 0;
  hasMouse = false;
  mouseDown = false;
  /** When true (DOM modal open), keyboard hotkeys and movement are ignored. */
  blocked = false;
  /** When true (active `playing` run), Tab / Space / arrows are game controls. */
  gameplayKeys = false;
  readonly actions = new Set<string>();
  private held = new Set<string>();
  private joyX = 0;
  private joyZ = 0;
  private joystickActive = false;
  private unsubscribe: Array<() => void> = [];

  constructor(private canvas: HTMLCanvasElement) {
    this.mouseX = window.innerWidth * 0.5;
    this.mouseY = window.innerHeight * 0.4;
    const on = <T extends Event>(
      el: Window | Document | HTMLElement,
      type: string,
      fn: (e: T) => void,
      opts?: AddEventListenerOptions,
    ) => {
      const h = fn as EventListener;
      el.addEventListener(type, h, opts);
      this.unsubscribe.push(() => el.removeEventListener(type, h, opts));
    };

    on<KeyboardEvent>(window, 'keydown', (e) => {
      if (this.blocked) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const ui = focusedUiControl();
      const startControl = isGameStartControl(ui);
      const uiWantsKey = !!ui && !startControl && isNavOrActivateKey(e.code);
      const captureGameplay = this.gameplayKeys && !ui;
      const captureMenuStart = !this.gameplayKeys && (!ui || startControl) && (e.code === 'Space' || e.code === 'Enter');
      const m = KEYMAP[e.code];

      if (!uiWantsKey) {
        if (captureGameplay && (m || e.code === 'Space' || e.code === 'Tab')) e.preventDefault();
        else if (captureMenuStart) e.preventDefault();
        else if (this.gameplayKeys && m) e.preventDefault();
      }

      if (e.repeat) return;
      if (uiWantsKey) return;
      if (m) this.held.add(e.code);
      this.actions.add(e.code);
      this.recompute();
    });
    on<KeyboardEvent>(window, 'keyup', (e) => {
      this.held.delete(e.code);
      this.recompute();
    });
    on<MouseEvent>(window, 'mousemove', (e) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
      this.hasMouse = true;
    });
    on<MouseEvent>(this.canvas, 'mousedown', (e) => {
      if (this.blocked) return;
      if (e.button === 0) this.mouseDown = true;
      if (e.button === 2) this.actions.add('MouseRight');
    });
    on<MouseEvent>(window, 'mouseup', (e) => {
      if (e.button === 0) this.mouseDown = false;
    });
    on<MouseEvent>(this.canvas, 'contextmenu', (e) => e.preventDefault());
    on(window, 'blur', () => this.reset());
    on(document, 'visibilitychange', () => {
      if (document.hidden) this.reset();
    });
  }

  setJoystick(x: number, z: number, active: boolean): void {
    this.joyX = x;
    this.joyZ = z;
    this.joystickActive = active;
    this.recompute();
  }

  triggerAction(code: string): void {
    this.actions.add(code);
  }

  consumeAction(code: string): boolean {
    const has = this.actions.has(code);
    if (has) this.actions.delete(code);
    return has;
  }

  clearActions(): void {
    this.actions.clear();
  }

  reset(): void {
    this.held.clear();
    this.joystickActive = false;
    this.joyX = 0;
    this.joyZ = 0;
    this.mouseDown = false;
    this.recompute();
  }

  recompute(): void {
    if (this.blocked) {
      this.moveX = 0;
      this.moveZ = 0;
      return;
    }
    let x = 0;
    let z = 0;
    for (const code of this.held) {
      const m = KEYMAP[code];
      if (m) {
        if (m[0] === 'x') x += m[1];
        else z += m[1];
      }
    }
    if (this.joystickActive) {
      x = this.joyX;
      z = this.joyZ;
    }
    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    this.moveX = Math.max(-1, Math.min(1, x));
    this.moveZ = Math.max(-1, Math.min(1, z));
  }

  get sensitivity(): number {
    return INPUT_CONFIG.MOUSE_SENS_X;
  }

  dispose(): void {
    for (const off of this.unsubscribe) off();
    this.unsubscribe = [];
    this.actions.clear();
    this.reset();
  }
}
