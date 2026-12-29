/**
 * Release-pipeline stage registry for «Пайплайн сред» (#27 / #52 / #53 / #54).
 * HUD copy, gate labels, and environment-rule text live here.
 */

export type StageId = 'dev' | 'staging' | 'preprod' | 'prod';

export const STAGE_IDS: readonly StageId[] = ['dev', 'staging', 'preprod', 'prod'];

export const STAGE_TRANSITION_DURATION = 1.2;

/** Campaign and each endless loop last this many waves. */
export const WAVES_PER_LOOP = 20;

/** Linear loop HP: +25% per loop after the first. */
export const LOOP_HP_STEP = 0.25;
/** Linear loop damage: +8% per loop after the first. */
export const LOOP_DAMAGE_STEP = 0.08;
/** Linear loop spawn-interval cut: −5% per loop after the first. */
export const LOOP_SPAWN_INTERVAL_STEP = 0.05;
/** Spawn interval never drops below 70% of the unlooped base. */
export const LOOP_SPAWN_INTERVAL_FLOOR = 0.7;

export function loopForWave(wave: number): number {
  const n = Math.max(1, Math.floor(wave));
  return Math.floor((n - 1) / WAVES_PER_LOOP) + 1;
}

export function localWaveForWave(wave: number): number {
  const n = Math.max(1, Math.floor(wave));
  return ((n - 1) % WAVES_PER_LOOP) + 1;
}

export function waveForLoopLocal(loop: number, localWave: number): number {
  const safeLoop = Math.max(1, Math.floor(loop));
  const safeLocal = Math.max(1, Math.min(WAVES_PER_LOOP, Math.floor(localWave)));
  return (safeLoop - 1) * WAVES_PER_LOOP + safeLocal;
}

export function loopHudLabel(loop: number): string {
  return `v${Math.max(1, Math.floor(loop))}.0`;
}

export function loopReleaseName(loop: number): string {
  return `Релиз ${loopHudLabel(loop)}`;
}

/** `1 + 0.25 * (loop - 1)` — loop 1 is 1.00, loop 2 is 1.25, loop 3 is 1.50. */
export function loopHpMul(loop: number): number {
  return 1 + LOOP_HP_STEP * Math.max(0, Math.floor(loop) - 1);
}

/** `1 + 0.08 * (loop - 1)` — loop 1 is 1.00, loop 2 is 1.08. */
export function loopDamageMul(loop: number): number {
  return 1 + LOOP_DAMAGE_STEP * Math.max(0, Math.floor(loop) - 1);
}

/** `max(0.70, 1 - 0.05 * (loop - 1))` — floor reached on loop 7. */
export function loopSpawnIntervalMul(loop: number): number {
  return Math.max(LOOP_SPAWN_INTERVAL_FLOOR, 1 - LOOP_SPAWN_INTERVAL_STEP * Math.max(0, Math.floor(loop) - 1));
}

export function loopCycleBossName(loop: number): string {
  const n = Math.max(1, Math.floor(loop));
  if (n <= 1) return 'Техдолг Продакшна';
  if (n === 2) return 'Техдолг Продакшна v2.0';
  if (n === 3) return 'Аудит Бесконечности';
  return `Техдолг Продакшна v${n}.0`;
}

export function bossNameForWave(wave: number): string {
  const local = localWaveForWave(wave);
  const loop = loopForWave(wave);
  if (local >= 20) return loopCycleBossName(loop);
  if (local >= 15) return 'Монолит Продакшна';
  if (local >= 10) return 'Король Техдолга';
  return 'Легаси-Монолит';
}

export interface StageFloorPaint {
  fill: string;
  grid: string;
  trace: string;
  traceAlt: string;
  node: string;
  nodeEmissive: string;
  ring: string;
  labelFill: string;
  subtitleFill: string;
}

export interface StageVisualTheme {
  id: StageId;
  description: string;
  background: number;
  fog: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  rimLightColor: number;
  rimLightIntensity: number;
  floorEmissive: number;
  floorEmissiveIntensity: number;
  floorPaint: StageFloorPaint;
  floorLabel: string;
  underColor: number;
  rimColor: number;
  rimEmissive: number;
  rimIntensity: number;
  rim2Color: number;
  rim2Emissive: number;
  rim2Intensity: number;
  rackEmissive: number;
  rackEmissiveIntensity: number;
  beaconColor: number;
  beaconEmissive: number;
  buildingColor: number;
  buildingEmissive: number;
  buildingEmissiveIntensity: number;
  dataCubeColor: number;
  dataCubeOpacity: number;
}

export interface StageDescriptor {
  id: StageId;
  name: string;
  subtitle: string;
  startWave: number;
  /** Last local wave of the stage inside a 20-wave loop. */
  endWave: number | null;
  /** Short arena-rule copy for HUD, pause, banners, and the next-wave forecast. */
  rule: string;
  visualTheme: StageVisualTheme;
}

const DEV_THEME: StageVisualTheme = {
  id: 'dev',
  description: 'Текущая просторная базовая арена и палитра Dev / Local',
  background: 0x08121f,
  fog: 0x08121f,
  fogDensity: 0.014,
  hemiSky: 0xa8e6ff,
  hemiGround: 0x1a1030,
  hemiIntensity: 1.55,
  keyColor: 0xfff1d6,
  keyIntensity: 2.1,
  rimLightColor: 0x33e6dc,
  rimLightIntensity: 1.1,
  floorEmissive: 0x67f5e8,
  floorEmissiveIntensity: 0.65,
  floorPaint: {
    fill: '#0c1a2b',
    grid: 'rgba(51, 230, 220, 0.08)',
    trace: 'rgba(51, 230, 220, 0.22)',
    traceAlt: '#145264',
    node: '#33e6dc',
    nodeEmissive: '#2dd4bf',
    ring: 'rgba(198, 255, 62, 0.22)',
    labelFill: 'rgba(198, 255, 62, 0.16)',
    subtitleFill: 'rgba(198, 255, 62, 0.16)',
  },
  floorLabel: 'DEV',
  underColor: 0x091320,
  rimColor: 0xc6ff3e,
  rimEmissive: 0x9be318,
  rimIntensity: 1.6,
  rim2Color: 0x33e6dc,
  rim2Emissive: 0x33e6dc,
  rim2Intensity: 1.2,
  rackEmissive: 0xffffff,
  rackEmissiveIntensity: 1.3,
  beaconColor: 0x33e6dc,
  beaconEmissive: 0x33e6dc,
  buildingColor: 0x4a6078,
  buildingEmissive: 0x67e8f9,
  buildingEmissiveIntensity: 0.45,
  dataCubeColor: 0x33e6dc,
  dataCubeOpacity: 0.65,
};

const STAGING_THEME: StageVisualTheme = {
  id: 'staging',
  description: 'Холодная палитра QA с жёлто-зелёными акцентами и более светлым полом',
  background: 0x0c1c28,
  fog: 0x123040,
  fogDensity: 0.013,
  hemiSky: 0xc8f4d8,
  hemiGround: 0x142418,
  hemiIntensity: 1.62,
  keyColor: 0xf4ffe0,
  keyIntensity: 2.05,
  rimLightColor: 0xd4ff4a,
  rimLightIntensity: 1.25,
  floorEmissive: 0xd4ff4a,
  floorEmissiveIntensity: 0.72,
  floorPaint: {
    fill: '#1a3340',
    grid: 'rgba(180, 230, 90, 0.12)',
    trace: 'rgba(198, 255, 62, 0.28)',
    traceAlt: '#3d6b28',
    node: '#d4ff4a',
    nodeEmissive: '#b6e03a',
    ring: 'rgba(212, 255, 74, 0.32)',
    labelFill: 'rgba(212, 255, 74, 0.28)',
    subtitleFill: 'rgba(180, 230, 140, 0.22)',
  },
  floorLabel: 'STAGING',
  underColor: 0x102028,
  rimColor: 0xd4ff4a,
  rimEmissive: 0xb6e03a,
  rimIntensity: 1.7,
  rim2Color: 0x8ee06a,
  rim2Emissive: 0x8ee06a,
  rim2Intensity: 1.25,
  rackEmissive: 0xe8ffd0,
  rackEmissiveIntensity: 1.25,
  beaconColor: 0xd4ff4a,
  beaconEmissive: 0xd4ff4a,
  buildingColor: 0x5a7868,
  buildingEmissive: 0xc6ff3e,
  buildingEmissiveIntensity: 0.5,
  dataCubeColor: 0xd4ff4a,
  dataCubeOpacity: 0.62,
};

const PREPROD_THEME: StageVisualTheme = {
  id: 'preprod',
  description: 'Канареечная палитра с оранжево-жёлтыми акцентами и тёплым туманом',
  background: 0x1a120c,
  fog: 0x2a1a0c,
  fogDensity: 0.016,
  hemiSky: 0xffe0b0,
  hemiGround: 0x2a1408,
  hemiIntensity: 1.48,
  keyColor: 0xffe2b8,
  keyIntensity: 2.15,
  rimLightColor: 0xffb020,
  rimLightIntensity: 1.3,
  floorEmissive: 0xffc14a,
  floorEmissiveIntensity: 0.78,
  floorPaint: {
    fill: '#24180e',
    grid: 'rgba(255, 176, 32, 0.12)',
    trace: 'rgba(255, 196, 64, 0.3)',
    traceAlt: '#8a4a12',
    node: '#ffd43b',
    nodeEmissive: '#ffb020',
    ring: 'rgba(255, 176, 32, 0.34)',
    labelFill: 'rgba(255, 196, 64, 0.3)',
    subtitleFill: 'rgba(255, 176, 32, 0.22)',
  },
  floorLabel: 'CANARY',
  underColor: 0x1a1008,
  rimColor: 0xffb020,
  rimEmissive: 0xff8c00,
  rimIntensity: 1.75,
  rim2Color: 0xffd43b,
  rim2Emissive: 0xffd43b,
  rim2Intensity: 1.3,
  rackEmissive: 0xffe8c0,
  rackEmissiveIntensity: 1.28,
  beaconColor: 0xffb020,
  beaconEmissive: 0xffb020,
  buildingColor: 0x7a6048,
  buildingEmissive: 0xffb020,
  buildingEmissiveIntensity: 0.52,
  dataCubeColor: 0xffd43b,
  dataCubeOpacity: 0.64,
};

const PROD_THEME: StageVisualTheme = {
  id: 'prod',
  description: 'Аварийное освещение: красные обода и маячки, тёмно-красный фон и туман',
  background: 0x1a0608,
  fog: 0x2a080c,
  fogDensity: 0.018,
  hemiSky: 0xff8a8a,
  hemiGround: 0x2a0608,
  hemiIntensity: 1.28,
  keyColor: 0xffc8b8,
  keyIntensity: 1.85,
  rimLightColor: 0xff2e4c,
  rimLightIntensity: 1.55,
  floorEmissive: 0xff3b4c,
  floorEmissiveIntensity: 0.82,
  floorPaint: {
    fill: '#1a080c',
    grid: 'rgba(255, 46, 76, 0.12)',
    trace: 'rgba(255, 70, 90, 0.3)',
    traceAlt: '#6b1020',
    node: '#ff4b63',
    nodeEmissive: '#ff2e4c',
    ring: 'rgba(255, 46, 76, 0.36)',
    labelFill: 'rgba(255, 70, 90, 0.32)',
    subtitleFill: 'rgba(255, 90, 100, 0.22)',
  },
  floorLabel: 'PROD',
  underColor: 0x140406,
  rimColor: 0xff2e4c,
  rimEmissive: 0xff1e3c,
  rimIntensity: 1.9,
  rim2Color: 0xff4b63,
  rim2Emissive: 0xff2e4c,
  rim2Intensity: 1.4,
  rackEmissive: 0xffd0d4,
  rackEmissiveIntensity: 1.35,
  beaconColor: 0xff2e4c,
  beaconEmissive: 0xff2e4c,
  buildingColor: 0x6a3840,
  buildingEmissive: 0xff2e4c,
  buildingEmissiveIntensity: 0.55,
  dataCubeColor: 0xff4b63,
  dataCubeOpacity: 0.68,
};

export const STAGES: Record<StageId, StageDescriptor> = {
  dev: {
    id: 'dev',
    name: 'Dev / Local',
    subtitle: 'Локальная песочница',
    startWave: 1,
    endWave: 5,
    rule: 'Просторная пустая арена',
    visualTheme: DEV_THEME,
  },
  staging: {
    id: 'staging',
    name: 'Staging / QA',
    subtitle: 'Проверка перед выкладкой',
    startWave: 6,
    endWave: 10,
    rule: 'Стойки-укрытия и сканер автотестов',
    visualTheme: STAGING_THEME,
  },
  preprod: {
    id: 'preprod',
    name: 'Pre-Prod / Canary',
    subtitle: 'Канареечный контур',
    startWave: 11,
    endWave: 15,
    rule: 'Конвейеры и отключаемые секторы',
    visualTheme: PREPROD_THEME,
  },
  prod: {
    id: 'prod',
    name: 'Production, 18:00',
    subtitle: 'Вечерний релиз',
    startWave: 16,
    endWave: 20,
    rule: 'Аварийная арена Production',
    visualTheme: PROD_THEME,
  },
};

export function isStageId(value: string): value is StageId {
  return (STAGE_IDS as readonly string[]).includes(value);
}

export function stageIdForWave(wave: number): StageId {
  const n = localWaveForWave(wave);
  if (n <= 5) return 'dev';
  if (n <= 10) return 'staging';
  if (n <= 15) return 'preprod';
  return 'prod';
}

export function getStage(id: StageId): StageDescriptor {
  return STAGES[id];
}

export function stageOrdinal(id: StageId): number {
  return STAGE_IDS.indexOf(id) + 1;
}

export function isLastWaveOfStage(wave: number): boolean {
  const n = localWaveForWave(wave);
  return n === 5 || n === 10 || n === 15;
}

export function isFirstWaveOfStage(wave: number): boolean {
  const n = localWaveForWave(wave);
  return n === getStage(stageIdForWave(wave)).startWave;
}

export function stageWaveRangeLabel(id: StageId): string {
  const stage = getStage(id);
  if (stage.endWave == null) return `волны ${stage.startWave}+`;
  return `волны ${stage.startWave}–${stage.endWave}`;
}

export function stageHudLabel(id: StageId): string {
  return `${stageOrdinal(id)}/4 · ${getStage(id).name}`;
}

export type GateId = 'urgentPatch' | 'coffeeRoom';

export const GATE_IDS: readonly GateId[] = ['urgentPatch', 'coffeeRoom'];

export interface GateDescriptor {
  id: GateId;
  name: string;
  description: string;
  shortEffect: string;
  price: string | null;
  color: string;
}

export const GATES: Record<GateId, GateDescriptor> = {
  urgentPatch: {
    id: 'urgentPatch',
    name: 'Срочный патч',
    description: 'Следующий этап сложнее, но сразу даётся ещё один выбор апгрейда',
    shortEffect: 'сложнее этап, +1 апгрейд',
    price: '− HP врагов +15%',
    color: '#ff4b63',
  },
  coffeeRoom: {
    id: 'coffeeRoom',
    name: 'Кофе-комната',
    description: 'HP восстанавливается полностью и даётся один бесплатный переброс карточек',
    shortEffect: 'полное HP и бесплатный переброс',
    price: null,
    color: '#c6ff3e',
  },
};

export function gateHudEffectLabel(effect: GateId | null, freeReroll: boolean): string | null {
  if (effect === 'urgentPatch') return 'Срочный патч';
  if (freeReroll) return 'Бесплатный переброс';
  return null;
}

export function gatePauseEffectLabel(effect: GateId | null, freeReroll: boolean): string | null {
  if (!effect) return null;
  if (effect === 'urgentPatch') return 'Срочный патч';
  if (freeReroll) return 'Кофе-комната · бесплатный переброс';
  return 'Кофе-комната';
}

export function isGateId(value: string): value is GateId {
  return (GATE_IDS as readonly string[]).includes(value);
}

export function getGate(id: GateId): GateDescriptor {
  return GATES[id];
}

/** Staging cover racks: four diagonal covers, 10 units from center. */
export const STAGING_COVER_DISTANCE = 10;
/** Production corner columns: four diagonal covers, 15 units from center. */
export const PROD_COLUMN_DISTANCE = 15;
export const COVER_WIDTH = 3.2;
export const COVER_DEPTH = 1.6;
export const COVER_HEIGHT = 4;
export const COVER_SPAWN_CLEARANCE = 1.5;
export const PLAYER_COVER_RADIUS = 0.85;
export const BOSS_COVER_RADIUS = 2.4;
export const ENEMY_BULLET_COVER_RADIUS = 0.28;

export const SCANNER_INTERVAL = 9;
export const SCANNER_FIRST_DELAY_STAGING = 5;
export const SCANNER_WARN_DURATION = 1.4;
export const SCANNER_ACTIVE_DURATION = 0.45;
export const SCANNER_WIDTH = 2.4;
export const SCANNER_DAMAGE = 14;
export const SCANNER_CENTER_JITTER = 3.2;

export const SECTOR_INTERVAL = 11;
export const SECTOR_WARN_DURATION = 1.6;
export const SECTOR_ACTIVE_DURATION = 3;
export const SECTOR_DAMAGE = 8;
export const SECTOR_TICK = 0.5;

export const CONVEYOR_WIDTH = 4;
export const CONVEYOR_SPEED = 3.5;
export const CONVEYOR_INTERVAL = 8;
export const CONVEYOR_WARN_DURATION = 1;

export const GATE_DISTANCE = 11;
export const GATE_ENTER_RADIUS = 2.2;
export const GATE_TIMEOUT = 25;

export const URGENT_PATCH_HP_MUL = 1.15;
export const URGENT_PATCH_SPAWN_INTERVAL_MUL = 0.9;

export interface CoverObstacle {
  x: number;
  z: number;
  yaw: number;
  halfW: number;
  halfD: number;
  height: number;
}

export interface ScannerBeam {
  /** Unit direction of the beam travel / strip axis. */
  dirX: number;
  dirZ: number;
  /** Point the infinite strip passes through (near arena center). */
  originX: number;
  originZ: number;
  width: number;
}

export interface ConveyorLane {
  axis: 'x' | 'z';
  dir: 1 | -1;
  warning: boolean;
}

export interface GatePlacement {
  id: GateId;
  x: number;
  z: number;
}

export function coversForStage(stageId: StageId): CoverObstacle[] {
  if (stageId === 'staging') return placeDiagonalCovers(STAGING_COVER_DISTANCE);
  if (stageId === 'prod') return placeDiagonalCovers(PROD_COLUMN_DISTANCE);
  return [];
}

export function placeDiagonalCovers(distance: number): CoverObstacle[] {
  const covers: CoverObstacle[] = [];
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + (i * Math.PI) / 2;
    covers.push({
      x: Math.sin(angle) * distance,
      z: Math.cos(angle) * distance,
      yaw: angle,
      halfW: COVER_WIDTH / 2,
      halfD: COVER_DEPTH / 2,
      height: COVER_HEIGHT,
    });
  }
  return covers;
}

export function worldToCoverLocal(cover: CoverObstacle, x: number, z: number): { lx: number; lz: number } {
  const dx = x - cover.x;
  const dz = z - cover.z;
  const c = Math.cos(cover.yaw);
  const s = Math.sin(cover.yaw);
  return {
    lx: dx * c - dz * s,
    lz: dx * s + dz * c,
  };
}

export function coverLocalToWorld(cover: CoverObstacle, lx: number, lz: number): { x: number; z: number } {
  const c = Math.cos(cover.yaw);
  const s = Math.sin(cover.yaw);
  return {
    x: cover.x + lx * c + lz * s,
    z: cover.z - lx * s + lz * c,
  };
}

export function pointHitsCover(
  x: number,
  z: number,
  cover: CoverObstacle,
  clearance = 0,
  radius = 0,
): boolean {
  const { lx, lz } = worldToCoverLocal(cover, x, z);
  const pad = clearance + radius;
  return Math.abs(lx) <= cover.halfW + pad && Math.abs(lz) <= cover.halfD + pad;
}

export function pointHitsAnyCover(
  x: number,
  z: number,
  covers: readonly CoverObstacle[],
  clearance = 0,
  radius = 0,
): boolean {
  for (const cover of covers) {
    if (pointHitsCover(x, z, cover, clearance, radius)) return true;
  }
  return false;
}

export function resolveCoverCollision(
  x: number,
  z: number,
  radius: number,
  covers: readonly CoverObstacle[],
): { x: number; z: number } {
  let px = x;
  let pz = z;
  for (let iter = 0; iter < 4; iter++) {
    let pushed = false;
    for (const cover of covers) {
      const resolved = pushCircleOutOfCover(px, pz, radius, cover);
      if (resolved.x !== px || resolved.z !== pz) {
        px = resolved.x;
        pz = resolved.z;
        pushed = true;
      }
    }
    if (!pushed) break;
  }
  return { x: px, z: pz };
}

function pushCircleOutOfCover(
  x: number,
  z: number,
  radius: number,
  cover: CoverObstacle,
): { x: number; z: number } {
  const { lx, lz } = worldToCoverLocal(cover, x, z);
  const hw = cover.halfW + radius;
  const hd = cover.halfD + radius;
  if (Math.abs(lx) >= hw || Math.abs(lz) >= hd) return { x, z };

  const penX = hw - Math.abs(lx);
  const penZ = hd - Math.abs(lz);
  let nlx = lx;
  let nlz = lz;
  if (penX < penZ) nlx = (lx >= 0 ? 1 : -1) * hw;
  else nlz = (lz >= 0 ? 1 : -1) * hd;
  return coverLocalToWorld(cover, nlx, nlz);
}

export function segmentHitsCover(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cover: CoverObstacle,
  radius = 0,
): boolean {
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (pointHitsCover(ax + (bx - ax) * t, az + (bz - az) * t, cover, 0, radius)) return true;
  }
  return false;
}

export function steerAroundCovers(
  x: number,
  z: number,
  targetX: number,
  targetZ: number,
  radius: number,
  covers: readonly CoverObstacle[],
): { x: number; z: number } {
  let dx = targetX - x;
  let dz = targetZ - z;
  const dist = Math.hypot(dx, dz) || 0.001;
  dx /= dist;
  dz /= dist;

  for (const cover of covers) {
    if (!segmentHitsCover(x, z, targetX, targetZ, cover, radius + 0.35)) continue;
    const toCoverX = cover.x - x;
    const toCoverZ = cover.z - z;
    const side = dx * toCoverZ - dz * toCoverX >= 0 ? 1 : -1;
    const tx = -dz * side;
    const tz = dx * side;
    dx = dx * 0.28 + tx * 0.92;
    dz = dz * 0.28 + tz * 0.92;
    const n = Math.hypot(dx, dz) || 0.001;
    return { x: dx / n, z: dz / n };
  }
  return { x: dx, z: dz };
}

export function pickScannerBeam(rand: () => number): ScannerBeam {
  const angle = rand() * Math.PI * 2;
  const dirX = Math.sin(angle);
  const dirZ = Math.cos(angle);
  const perpX = dirZ;
  const perpZ = -dirX;
  const offset = (rand() * 2 - 1) * SCANNER_CENTER_JITTER;
  return {
    dirX,
    dirZ,
    originX: perpX * offset,
    originZ: perpZ * offset,
    width: SCANNER_WIDTH,
  };
}

export function pointHitsScannerBeam(x: number, z: number, beam: ScannerBeam, radius = 0): boolean {
  const perpX = beam.dirZ;
  const perpZ = -beam.dirX;
  const dist = Math.abs((x - beam.originX) * perpX + (z - beam.originZ) * perpZ);
  return dist <= beam.width / 2 + radius;
}

/** Four floor sectors split by the arena diagonals. */
export function sectorIndexAt(x: number, z: number): number {
  if (Math.abs(x) >= Math.abs(z)) return x >= 0 ? 0 : 1;
  return z >= 0 ? 2 : 3;
}

export function pickDisabledSector(rand: () => number, previous: number | null): number {
  const choices = [0, 1, 2, 3].filter((idx) => idx !== previous);
  const idx = Math.min(choices.length - 1, Math.floor(rand() * choices.length));
  return choices[idx] ?? 0;
}

export function pointInConveyorLane(x: number, z: number, axis: 'x' | 'z', width = CONVEYOR_WIDTH): boolean {
  const half = width / 2;
  return axis === 'x' ? Math.abs(z) <= half : Math.abs(x) <= half;
}

export function conveyorPush(
  x: number,
  z: number,
  lanes: readonly ConveyorLane[],
  speed = CONVEYOR_SPEED,
): { vx: number; vz: number } {
  let vx = 0;
  let vz = 0;
  for (const lane of lanes) {
    if (!pointInConveyorLane(x, z, lane.axis)) continue;
    if (lane.axis === 'x') vx += lane.dir * speed;
    else vz += lane.dir * speed;
  }
  return { vx, vz };
}

export function shouldOpenGatesAfterWave(wave: number, endless: boolean): boolean {
  const local = localWaveForWave(wave);
  if (local === 5 || local === 10 || local === 15) return true;
  // Last wave of a loop: campaign victory stays on the win screen; endless opens gates into the next loop.
  return local === 20 && endless;
}

export function nextStageAfterWave(wave: number): StageId {
  return stageIdForWave(Math.floor(wave) + 1);
}

export function placeGates(rand: () => number): GatePlacement[] {
  const urgentLeft = rand() < 0.5;
  const leftId: GateId = urgentLeft ? 'urgentPatch' : 'coffeeRoom';
  const rightId: GateId = urgentLeft ? 'coffeeRoom' : 'urgentPatch';
  return [
    { id: leftId, x: -GATE_DISTANCE, z: 0 },
    { id: rightId, x: GATE_DISTANCE, z: 0 },
  ];
}

export function nearestGate(px: number, pz: number, gates: readonly GatePlacement[]): GatePlacement | null {
  let best: GatePlacement | null = null;
  let bestD = Infinity;
  for (const gate of gates) {
    const d = Math.hypot(px - gate.x, pz - gate.z);
    if (d < bestD) {
      bestD = d;
      best = gate;
    }
  }
  return best;
}

export function firstScannerDelayForWave(wave: number): number {
  return localWaveForWave(wave) === getStage('staging').startWave ? SCANNER_FIRST_DELAY_STAGING : SCANNER_INTERVAL;
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

export function lerpHexColor(from: number, to: number, t: number): number {
  const k = Math.max(0, Math.min(1, t));
  const r = lerpChannel((from >> 16) & 255, (to >> 16) & 255, k);
  const g = lerpChannel((from >> 8) & 255, (to >> 8) & 255, k);
  const b = lerpChannel(from & 255, to & 255, k);
  return (r << 16) | (g << 8) | b;
}

function lerpNumber(from: number, to: number, t: number): number {
  return from + (to - from) * Math.max(0, Math.min(1, t));
}

/** Interpolate numeric theme fields. Floor paint and label snap to the destination. */
export function lerpStageTheme(from: StageVisualTheme, to: StageVisualTheme, t: number): StageVisualTheme {
  const k = Math.max(0, Math.min(1, t));
  if (k <= 0) return from;
  if (k >= 1) return to;
  return {
    id: to.id,
    description: to.description,
    background: lerpHexColor(from.background, to.background, k),
    fog: lerpHexColor(from.fog, to.fog, k),
    fogDensity: lerpNumber(from.fogDensity, to.fogDensity, k),
    hemiSky: lerpHexColor(from.hemiSky, to.hemiSky, k),
    hemiGround: lerpHexColor(from.hemiGround, to.hemiGround, k),
    hemiIntensity: lerpNumber(from.hemiIntensity, to.hemiIntensity, k),
    keyColor: lerpHexColor(from.keyColor, to.keyColor, k),
    keyIntensity: lerpNumber(from.keyIntensity, to.keyIntensity, k),
    rimLightColor: lerpHexColor(from.rimLightColor, to.rimLightColor, k),
    rimLightIntensity: lerpNumber(from.rimLightIntensity, to.rimLightIntensity, k),
    floorEmissive: lerpHexColor(from.floorEmissive, to.floorEmissive, k),
    floorEmissiveIntensity: lerpNumber(from.floorEmissiveIntensity, to.floorEmissiveIntensity, k),
    floorPaint: to.floorPaint,
    floorLabel: to.floorLabel,
    underColor: lerpHexColor(from.underColor, to.underColor, k),
    rimColor: lerpHexColor(from.rimColor, to.rimColor, k),
    rimEmissive: lerpHexColor(from.rimEmissive, to.rimEmissive, k),
    rimIntensity: lerpNumber(from.rimIntensity, to.rimIntensity, k),
    rim2Color: lerpHexColor(from.rim2Color, to.rim2Color, k),
    rim2Emissive: lerpHexColor(from.rim2Emissive, to.rim2Emissive, k),
    rim2Intensity: lerpNumber(from.rim2Intensity, to.rim2Intensity, k),
    rackEmissive: lerpHexColor(from.rackEmissive, to.rackEmissive, k),
    rackEmissiveIntensity: lerpNumber(from.rackEmissiveIntensity, to.rackEmissiveIntensity, k),
    beaconColor: lerpHexColor(from.beaconColor, to.beaconColor, k),
    beaconEmissive: lerpHexColor(from.beaconEmissive, to.beaconEmissive, k),
    buildingColor: lerpHexColor(from.buildingColor, to.buildingColor, k),
    buildingEmissive: lerpHexColor(from.buildingEmissive, to.buildingEmissive, k),
    buildingEmissiveIntensity: lerpNumber(from.buildingEmissiveIntensity, to.buildingEmissiveIntensity, k),
    dataCubeColor: lerpHexColor(from.dataCubeColor, to.dataCubeColor, k),
    dataCubeOpacity: lerpNumber(from.dataCubeOpacity, to.dataCubeOpacity, k),
  };
}
