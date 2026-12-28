/**
 * Incident framework for «Инциденты в проде» (#25 / #28).
 * Playable mechanics and 3D targets land in #29; this module owns types, constants,
 * scheduling helpers, and safe spawn-point selection.
 */

import { ARENA_RADIUS } from './config';

export type IncidentType = 'service' | 'pipeline' | 'deploy';
export type IncidentPhase = 'idle' | 'scheduled' | 'active' | 'completed' | 'failed';

export const INCIDENT_TYPES: readonly IncidentType[] = ['service', 'pipeline', 'deploy'];

export const INCIDENT_LABELS: Record<IncidentType, string> = {
  service: 'Упавший сервис',
  pipeline: 'Сломанный пайплайн',
  deploy: 'Деплой на паузе',
};

/** Incidents start on wave 2; wave 1 is the warm-up. */
export const INCIDENT_MIN_WAVE = 2;

/** Seconds after wave start before a scheduled incident appears. */
export const INCIDENT_DELAY_MIN = 6;
export const INCIDENT_DELAY_MAX = 8;

/** Alternative trigger: killsInWave / waveQuota. Whichever comes first. */
export const INCIDENT_QUOTA_TRIGGER = 0.3;

/**
 * Max distance from arena center for incident spawn points.
 * Spec: ≤ 17–18 with ARENA_RADIUS = 24.
 */
export const INCIDENT_SPAWN_RADIUS = 18;

export const INCIDENT_TIMERS: Record<IncidentType, number> = {
  service: 18,
  pipeline: 20,
  deploy: 18,
};

export const SERVICE_HOLD_DURATION = 3.5;
export const SERVICE_ZONE_RADIUS = 4.2;
export const PIPELINE_SPAWN_INTERVAL = 4;
export const DEPLOY_ARTIFACT_COUNT = 3;

/**
 * Until #29 ships the three playable mechanics, auto-trigger stays off so a
 * normal run never leaves the player with an unsolvable incident and a penalty.
 * The scheduler and state machine still run; debug hooks exercise them.
 */
export const INCIDENTS_AUTO_ENABLED = false;

export interface IncidentVent {
  active: boolean;
  x: number;
  z: number;
  radius: number;
}

export interface IncidentSpawnPoint {
  x: number;
  z: number;
}

export function isBossWave(wave: number): boolean {
  return wave % 5 === 0;
}

export function shouldScheduleIncident(wave: number): boolean {
  return wave >= INCIDENT_MIN_WAVE && !isBossWave(wave);
}

export function pickIncidentType(rand: () => number): IncidentType {
  const idx = Math.min(INCIDENT_TYPES.length - 1, Math.floor(rand() * INCIDENT_TYPES.length));
  return INCIDENT_TYPES[idx] ?? 'service';
}

export function pickIncidentDelay(rand: () => number): number {
  return INCIDENT_DELAY_MIN + rand() * (INCIDENT_DELAY_MAX - INCIDENT_DELAY_MIN);
}

export function incidentTimerFor(type: IncidentType): number {
  return INCIDENT_TIMERS[type];
}

export function incidentQuotaReached(killsInWave: number, waveQuota: number): boolean {
  if (waveQuota <= 0) return false;
  return killsInWave / waveQuota >= INCIDENT_QUOTA_TRIGGER;
}

export function incidentOverlapsVent(
  x: number,
  z: number,
  vents: readonly IncidentVent[],
  clearance = SERVICE_ZONE_RADIUS,
): boolean {
  for (const vent of vents) {
    if (!vent.active) continue;
    if (Math.hypot(x - vent.x, z - vent.z) < vent.radius + clearance) return true;
  }
  return false;
}

function clampToSpawnRadius(x: number, z: number, maxRadius: number): IncidentSpawnPoint {
  const r = Math.hypot(x, z);
  if (r <= maxRadius || r <= 1e-6) return { x, z };
  const s = maxRadius / r;
  return { x: x * s, z: z * s };
}

/**
 * Pick a spawn point within INCIDENT_SPAWN_RADIUS of the arena center,
 * avoiding overlap with active rack-overheat vents.
 */
export function pickIncidentSpawnPoint(
  rand: () => number,
  vents: readonly IncidentVent[],
  clearance = SERVICE_ZONE_RADIUS,
  maxRadius = INCIDENT_SPAWN_RADIUS,
): IncidentSpawnPoint {
  const radius = Math.min(maxRadius, ARENA_RADIUS);
  let best: IncidentSpawnPoint = { x: 0, z: 0 };
  let bestGap = -Infinity;

  for (let attempt = 0; attempt < 48; attempt++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * radius;
    const point = clampToSpawnRadius(Math.sin(angle) * dist, Math.cos(angle) * dist, radius);
    if (!incidentOverlapsVent(point.x, point.z, vents, clearance)) return point;

    let nearest = Infinity;
    for (const vent of vents) {
      if (!vent.active) continue;
      nearest = Math.min(nearest, Math.hypot(point.x - vent.x, point.z - vent.z) - vent.radius);
    }
    if (nearest > bestGap) {
      bestGap = nearest;
      best = point;
    }
  }

  // Deterministic fallback: sample a ring and keep the point farthest from vents.
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const point = clampToSpawnRadius(Math.sin(angle) * radius, Math.cos(angle) * radius, radius);
    if (!incidentOverlapsVent(point.x, point.z, vents, clearance)) return point;
    let nearest = Infinity;
    for (const vent of vents) {
      if (!vent.active) continue;
      nearest = Math.min(nearest, Math.hypot(point.x - vent.x, point.z - vent.z) - vent.radius);
    }
    if (nearest > bestGap) {
      bestGap = nearest;
      best = point;
    }
  }

  return clampToSpawnRadius(best.x, best.z, radius);
}
