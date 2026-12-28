/**
 * Release-pipeline stage registry for «Пайплайн сред» (#27 / #52).
 * Arena rules, gate choice, HUD, banners, and audio land in later issues.
 */

export type StageId = 'dev' | 'staging' | 'preprod' | 'prod';

export const STAGE_IDS: readonly StageId[] = ['dev', 'staging', 'preprod', 'prod'];

export const STAGE_TRANSITION_DURATION = 1.2;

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
  /** Last campaign wave of the stage. `null` means the stage continues in endless mode. */
  endWave: number | null;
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
    endWave: 3,
    visualTheme: DEV_THEME,
  },
  staging: {
    id: 'staging',
    name: 'Staging / QA',
    subtitle: 'Проверка перед выкладкой',
    startWave: 4,
    endWave: 6,
    visualTheme: STAGING_THEME,
  },
  preprod: {
    id: 'preprod',
    name: 'Pre-Prod / Canary',
    subtitle: 'Канареечный контур',
    startWave: 7,
    endWave: 9,
    visualTheme: PREPROD_THEME,
  },
  prod: {
    id: 'prod',
    name: 'Production, 18:00',
    subtitle: 'Вечерний релиз',
    startWave: 10,
    endWave: null,
    visualTheme: PROD_THEME,
  },
};

export function isStageId(value: string): value is StageId {
  return (STAGE_IDS as readonly string[]).includes(value);
}

export function stageIdForWave(wave: number): StageId {
  const n = Math.max(1, Math.floor(wave));
  if (n <= 3) return 'dev';
  if (n <= 6) return 'staging';
  if (n <= 9) return 'preprod';
  return 'prod';
}

export function getStage(id: StageId): StageDescriptor {
  return STAGES[id];
}

export function stageOrdinal(id: StageId): number {
  return STAGE_IDS.indexOf(id) + 1;
}

export function isLastWaveOfStage(wave: number): boolean {
  const n = Math.floor(wave);
  return n === 3 || n === 6 || n === 9;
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
