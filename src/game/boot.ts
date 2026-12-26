import { FridayGame } from './game';

let instance: FridayGame | null = null;

export function startGame(container: HTMLElement): FridayGame {
  if (instance) instance.dispose();
  instance = new FridayGame(container);
  (window as unknown as { __gameProbe: unknown }).__gameProbe = {
    getRendererInfo: () => {
      const r = instance?.renderer;
      if (!r) return null;
      return {
        isWebGL2: r.capabilities.isWebGL2,
        maxTextureSize: r.capabilities.maxTextureSize,
        precision: r.capabilities.precision,
        drawCalls: r.info.render.calls,
        triangles: r.info.render.triangles,
      };
    },
    getState: () => ({
      state: instance?.state.current,
      score: instance?.score,
      kills: instance?.kills,
      wave: instance?.wave,
      hp: instance?.hp,
      enemies: instance?.enemies.length,
      projectiles: instance?.projectiles.activeCount(),
      particles: instance?.particles.activeCount(),
      playerPos: instance ? { ...instance.player.pos } : null,
      rendererReady: Boolean(instance?.renderer),
      rigInScene: Boolean(instance && instance.rig.root.parent === instance.scene),
      rigVisible: instance?.rig.root.visible,
    }),
  };
  (window as unknown as { __GAME_READY__: boolean }).__GAME_READY__ = true;
  (window as unknown as { __gameDebug: unknown }).__gameDebug = instance;
  return instance;
}

export function stopGame(): void {
  instance?.dispose();
  instance = null;
}

export function getGame(): FridayGame | null {
  return instance;
}
