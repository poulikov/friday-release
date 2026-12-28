/**
 * Shared evolution registry for «Стек релиза» (#24 / #36 / #37 / #38).
 * HUD hints read this registry; combat effects stay in game.ts.
 */

import { type WeaponId } from './career';
import { UPGRADES, type UpgradeKey } from './config';

export type EvolutionId =
  | 'staticAnalyzer'
  | 'canaryDeploy'
  | 'rubberDuckDebugging'
  | 'distributedTracing'
  | 'autocomplete';

export interface EvolutionDefinition {
  id: EvolutionId;
  weaponId: WeaponId;
  upgradeKey: UpgradeKey;
  name: string;
  shortDescription: string;
}

export interface EvolutionProgress {
  level: number;
  maxLevel: number;
  unlocked: boolean;
}

export const EVOLUTIONS: readonly EvolutionDefinition[] = [
  {
    id: 'staticAnalyzer',
    weaponId: 'laser',
    upgradeKey: 'freeze',
    name: 'Статический анализатор',
    shortDescription: 'Луч замораживает всю линию врагов',
  },
  {
    id: 'canaryDeploy',
    weaponId: 'plasma',
    upgradeKey: 'rockets',
    name: 'Канареечный деплой',
    shortDescription: 'Каждый залп оставляет на арене горящую зону',
  },
  {
    id: 'rubberDuckDebugging',
    weaponId: 'void',
    upgradeKey: 'ducks',
    name: 'Rubber Duck Debugging',
    shortDescription: 'Утки взрываются при контакте с багами',
  },
  {
    id: 'distributedTracing',
    weaponId: 'rail',
    upgradeKey: 'drones',
    name: 'Распределённая трассировка',
    shortDescription: 'Луч проходит через дронов и ветвится',
  },
  {
    id: 'autocomplete',
    weaponId: 'macro',
    upgradeKey: 'multishot',
    name: 'Автодополнение',
    shortDescription: 'Веер выстрелов становится круговым',
  },
];

const EVOLUTION_BY_ID = new Map<EvolutionId, EvolutionDefinition>(EVOLUTIONS.map((evo) => [evo.id, evo]));
const EVOLUTION_BY_WEAPON = new Map<WeaponId, EvolutionDefinition>(EVOLUTIONS.map((evo) => [evo.weaponId, evo]));
const EVOLUTION_BY_UPGRADE = new Map<UpgradeKey, EvolutionDefinition>(EVOLUTIONS.map((evo) => [evo.upgradeKey, evo]));

export function getEvolutionById(id: EvolutionId): EvolutionDefinition | undefined {
  return EVOLUTION_BY_ID.get(id);
}

export function getEvolutionForWeapon(weaponId: WeaponId): EvolutionDefinition | undefined {
  return EVOLUTION_BY_WEAPON.get(weaponId);
}

export function getEvolutionForUpgrade(upgradeKey: UpgradeKey): EvolutionDefinition | undefined {
  return EVOLUTION_BY_UPGRADE.get(upgradeKey);
}

export function getPairedUpgradeForWeapon(weaponId: WeaponId): UpgradeKey | undefined {
  return EVOLUTION_BY_WEAPON.get(weaponId)?.upgradeKey;
}

/** Always read the cap from `UPGRADES` so evolution unlocks cannot drift from upgrade data. */
export function getUpgradeMaxLevel(upgradeKey: UpgradeKey): number {
  const spec = UPGRADES.find((upgrade) => upgrade.key === upgradeKey);
  if (!spec) {
    throw new Error(`Unknown upgrade key: ${upgradeKey}`);
  }
  return spec.maxLevel;
}

export function isEvolutionUnlockMet(upgradeKey: UpgradeKey, upgradeLevel: number): boolean {
  return upgradeLevel >= getUpgradeMaxLevel(upgradeKey);
}

export function getEvolutionProgress(upgradeKey: UpgradeKey, upgradeLevel: number): EvolutionProgress {
  const maxLevel = getUpgradeMaxLevel(upgradeKey);
  const level = Math.max(0, upgradeLevel);
  return {
    level,
    maxLevel,
    unlocked: level >= maxLevel,
  };
}

export function isEvolutionActive(
  evolutionId: EvolutionId,
  unlocked: ReadonlySet<EvolutionId>,
  equippedWeapon: WeaponId,
): boolean {
  const evolution = EVOLUTION_BY_ID.get(evolutionId);
  return !!evolution && unlocked.has(evolutionId) && evolution.weaponId === equippedWeapon;
}

/** «Статический анализатор»: guaranteed freeze, same duration as «Карантин на проде». */
export const STATIC_ANALYZER_FREEZE_DURATION = 2.0;

/** «Канареечный деплой»: one burning zone per plasma volley. */
export const CANARY_ZONE_RADIUS = 3;
export const CANARY_ZONE_LIFETIME = 3;
export const CANARY_ZONE_TICK = 0.5;
export const CANARY_ZONE_DAMAGE = 16;
export const CANARY_ZONE_MAX = 8;
export const CANARY_VOLLEY_POOL = 16;

/** «Rubber Duck Debugging»: contact blast around an orbital duck. */
export const DUCK_BLAST_RADIUS = 3;
export const DUCK_BLAST_COOLDOWN = 0.55;

/** «Распределённая трассировка»: rail beams branch through companion drones. */
export const RAIL_BRANCH_COUNT = 2;
export const RAIL_BRANCH_RANGE = 1.9;
export const RAIL_BRANCH_TARGET_RANGE = 22;

/** «Автодополнение»: circular macro volley, at least as many shots as the max fan. */
export const AUTOCOMPLETE_SHOT_COUNT = 8;
