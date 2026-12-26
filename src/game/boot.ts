import { FridayGame } from './game';

declare global {
  interface Window {
    __gameProbe?: () => { x: number; y: number; z: number };
    __GAME_READY__?: boolean;
    __gameDebug?: Record<string, unknown>;
    __fridayGame?: FridayGame | null;
  }
}

let current: FridayGame | null = null;

export function getGame(): FridayGame | null {
  return current;
}

export function startGame(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement | null = null): void {
  stopGame();
  window.__GAME_READY__ = false;
  current = new FridayGame(canvas, overlay);
  window.__fridayGame = current;
  window.__gameProbe = () => {
    const g = current;
    if (!g) return { x: 0, y: 0, z: 0 };
    const rootPos = (g as unknown as { playerRig: { root: { position: { x: number; y: number; z: number } } } }).playerRig.root.position;
    return { x: rootPos.x, y: rootPos.y, z: rootPos.z };
  };
  window.__gameDebug = {
    jumpToWave: (n: number) => current?.debugJumpToWave(n),
    busy: () => current?.debugBusyScene(),
    gameOver: () => current?.debugForceGameOver(),
    victory: () => current?.debugForceVictory(),
    hotfix: () => {
      const g = current as unknown as { hotfix: number; tryHotfix: () => void } | null;
      if (g) {
        g.hotfix = 100;
        g.tryHotfix();
      }
    },
  };
}

export function stopGame(): void {
  current?.dispose();
  current = null;
  window.__fridayGame = null;
}