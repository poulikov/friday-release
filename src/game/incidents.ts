/**
 * Incident framework, playable objectives, and HUD copy for «Инциденты в проде»
 * (#25 / #28 / #29 / #30).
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

export const INCIDENT_REWARDS: Record<IncidentType, string> = {
  service: 'бонусный апгрейд + токены',
  pipeline: '100% хотфикса + токены',
  deploy: '+25 HP, +40% хотфикса + токены',
};

export const INCIDENT_SUCCESS_TITLE = 'Инцидент закрыт';
export const INCIDENT_FAIL_TITLE = 'Инцидент ушёл в прод';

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
export const PIPELINE_NODE_BASE_HP = 118;
export const PIPELINE_NODE_RADIUS = 1.75;
export const PIPELINE_MINI_MIN = 2;
export const PIPELINE_MINI_MAX = 3;
export const DEPLOY_ARTIFACT_COUNT = 3;
export const DEPLOY_ARTIFACT_CLEARANCE = 1.6;
export const DEPLOY_ARTIFACT_MIN_GAP = 8;
export const DEPLOY_COLLECT_RADIUS = 1.85;
export const DEPLOY_HEAL = 25;
export const DEPLOY_HOTFIX = 40;
export const INCIDENT_TOKEN_BURST = 10;
export const INCIDENT_TOKEN_VALUE = 14;

/** Auto-trigger is on now that all three incidents have playable objectives. */
export const INCIDENTS_AUTO_ENABLED = true;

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

export function pickIncidentType(rand: () => number, previous?: IncidentType | null): IncidentType {
  const pool = previous ? INCIDENT_TYPES.filter((type) => type !== previous) : INCIDENT_TYPES;
  const choices = pool.length > 0 ? pool : INCIDENT_TYPES;
  const idx = Math.min(choices.length - 1, Math.floor(rand() * choices.length));
  return choices[idx] ?? 'service';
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

export function pipelineHpScale(wave: number): number {
  return 1 + (Math.max(1, wave) - 1) * 0.21;
}

export function pipelineNodeMaxHp(wave: number, hpMul = 1): number {
  return PIPELINE_NODE_BASE_HP * pipelineHpScale(wave) * hpMul;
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
  blocked?: (x: number, z: number) => boolean,
): IncidentSpawnPoint {
  const radius = Math.min(maxRadius, ARENA_RADIUS);
  let best: IncidentSpawnPoint = { x: 0, z: 0 };
  let bestGap = -Infinity;
  const isBlocked = (x: number, z: number): boolean =>
    incidentOverlapsVent(x, z, vents, clearance) || !!blocked?.(x, z);

  for (let attempt = 0; attempt < 48; attempt++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * radius;
    const point = clampToSpawnRadius(Math.sin(angle) * dist, Math.cos(angle) * dist, radius);
    if (!isBlocked(point.x, point.z)) return point;

    let nearest = Infinity;
    for (const vent of vents) {
      if (!vent.active) continue;
      nearest = Math.min(nearest, Math.hypot(point.x - vent.x, point.z - vent.z) - vent.radius);
    }
    if (blocked?.(point.x, point.z)) nearest = Math.min(nearest, 0);
    if (nearest > bestGap) {
      bestGap = nearest;
      best = point;
    }
  }

  // Deterministic fallback: sample a ring and keep the point farthest from vents.
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const point = clampToSpawnRadius(Math.sin(angle) * radius, Math.cos(angle) * radius, radius);
    if (!isBlocked(point.x, point.z)) return point;
    let nearest = Infinity;
    for (const vent of vents) {
      if (!vent.active) continue;
      nearest = Math.min(nearest, Math.hypot(point.x - vent.x, point.z - vent.z) - vent.radius);
    }
    if (blocked?.(point.x, point.z)) nearest = Math.min(nearest, 0);
    if (nearest > bestGap) {
      bestGap = nearest;
      best = point;
    }
  }

  return clampToSpawnRadius(best.x, best.z, radius);
}

function artifactSeparated(point: IncidentSpawnPoint, placed: readonly IncidentSpawnPoint[], minGap: number): boolean {
  for (const other of placed) {
    if (Math.hypot(point.x - other.x, point.z - other.z) < minGap) return false;
  }
  return true;
}

/**
 * Place deploy artifacts on well-spaced points inside the incident spawn radius,
 * avoiding active rack-overheat vents.
 */
export function pickDeployArtifactPoints(
  rand: () => number,
  vents: readonly IncidentVent[],
  count = DEPLOY_ARTIFACT_COUNT,
  minGap = DEPLOY_ARTIFACT_MIN_GAP,
  clearance = DEPLOY_ARTIFACT_CLEARANCE,
  maxRadius = INCIDENT_SPAWN_RADIUS,
  blocked?: (x: number, z: number) => boolean,
): IncidentSpawnPoint[] {
  const points: IncidentSpawnPoint[] = [];
  const radius = Math.min(maxRadius, ARENA_RADIUS);

  for (let n = 0; n < count; n++) {
    let chosen: IncidentSpawnPoint | null = null;
    for (let attempt = 0; attempt < 72; attempt++) {
      const candidate = pickIncidentSpawnPoint(rand, vents, clearance, radius, blocked);
      if (
        artifactSeparated(candidate, points, minGap)
        && !incidentOverlapsVent(candidate.x, candidate.z, vents, clearance)
        && !blocked?.(candidate.x, candidate.z)
      ) {
        chosen = candidate;
        break;
      }
    }
    if (!chosen) {
      let best: IncidentSpawnPoint | null = null;
      let bestScore = -Infinity;
      for (let ring = 0; ring < 3; ring++) {
        const dist = Math.min(radius, 9 + ring * 3 + (n % 2) * 1.5);
        for (let i = 0; i < 36; i++) {
          const angle = (i / 36) * Math.PI * 2 + n * 0.7;
          const candidate = clampToSpawnRadius(Math.sin(angle) * dist, Math.cos(angle) * dist, radius);
          if (incidentOverlapsVent(candidate.x, candidate.z, vents, clearance) || blocked?.(candidate.x, candidate.z)) continue;
          let nearest = points.length === 0 ? minGap : Infinity;
          for (const other of points) nearest = Math.min(nearest, Math.hypot(candidate.x - other.x, candidate.z - other.z));
          if (nearest > bestScore) {
            bestScore = nearest;
            best = candidate;
          }
        }
      }
      chosen = best ?? pickIncidentSpawnPoint(rand, vents, clearance, radius, blocked);
    }
    points.push(chosen);
  }

  return points;
}
