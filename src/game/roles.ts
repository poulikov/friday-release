/**
 * Engineer-role registry for «Глубокий релиз» (#69).
 * A role is chosen on the title screen and stays locked for the whole run.
 */

export type RoleId = 'developer' | 'qa' | 'sre' | 'security';

export const ROLE_IDS: readonly RoleId[] = ['developer', 'qa', 'sre', 'security'];

export const DEFAULT_ROLE: RoleId = 'developer';

export type RoleUnlockKind = 'always' | 'campaignWin' | 'sev3Win' | 'sev2Win';

export interface RoleModifiers {
  fireRateMul: number;
  maxHpMul: number;
  maxHpAdd: number;
  telegraphLeadSec: number;
  eliteDamageMul: number;
  regularDamageMul: number;
  dashCooldownMul: number;
  projectileDamageMul: number;
  incomingDamageMul: number;
  envDamageMul: number;
  moveSpeedMul: number;
}

export interface RoleSpec {
  id: RoleId;
  name: string;
  perk: string;
  tradeoff: string;
  unlockHint: string;
  unlock: RoleUnlockKind;
  modifiers: RoleModifiers;
}

const BASE_MODIFIERS: RoleModifiers = {
  fireRateMul: 1,
  maxHpMul: 1,
  maxHpAdd: 0,
  telegraphLeadSec: 0,
  eliteDamageMul: 1,
  regularDamageMul: 1,
  dashCooldownMul: 1,
  projectileDamageMul: 1,
  incomingDamageMul: 1,
  envDamageMul: 1,
  moveSpeedMul: 1,
};

export const ROLES: readonly RoleSpec[] = [
  {
    id: 'developer',
    name: 'Разработчик',
    perk: '+10% скорострельность',
    tradeoff: '−5% max HP',
    unlockHint: 'Открыт сразу',
    unlock: 'always',
    modifiers: {
      ...BASE_MODIFIERS,
      fireRateMul: 1.1,
      maxHpMul: 0.95,
    },
  },
  {
    id: 'qa',
    name: 'QA',
    perk: 'Телеграфы врагов и боссов видны на 0.3 с раньше, +10% урона по элите',
    tradeoff: '−10% урона по обычным врагам',
    unlockHint: 'Победи кампанию хотя бы раз',
    unlock: 'campaignWin',
    modifiers: {
      ...BASE_MODIFIERS,
      telegraphLeadSec: 0.3,
      eliteDamageMul: 1.1,
      regularDamageMul: 0.9,
    },
  },
  {
    id: 'sre',
    name: 'SRE',
    perk: '+20 max HP, откат рывка на 15% короче',
    tradeoff: '−8% урона снарядов',
    unlockHint: 'Победи кампанию на SEV-3',
    unlock: 'sev3Win',
    modifiers: {
      ...BASE_MODIFIERS,
      maxHpAdd: 20,
      dashCooldownMul: 0.85,
      projectileDamageMul: 0.92,
    },
  },
  {
    id: 'security',
    name: 'Безопасник',
    perk: '−12% входящего урона, опасности среды −25%',
    tradeoff: '−6% скорости передвижения',
    unlockHint: 'Победи кампанию на SEV-2',
    unlock: 'sev2Win',
    modifiers: {
      ...BASE_MODIFIERS,
      incomingDamageMul: 0.88,
      envDamageMul: 0.75,
      moveSpeedMul: 0.94,
    },
  },
];

const ROLE_BY_ID = new Map<RoleId, RoleSpec>(ROLES.map((role) => [role.id, role]));

export const ROLE_ID_SET = new Set<string>(ROLE_IDS);

export function isRoleId(value: unknown): value is RoleId {
  return typeof value === 'string' && ROLE_ID_SET.has(value);
}

export function getRole(id: RoleId): RoleSpec {
  return ROLE_BY_ID.get(id) ?? ROLES[0];
}

export function defaultRoleModifiers(): RoleModifiers {
  return { ...BASE_MODIFIERS };
}

/** Max HP after additive SRE bonus and multiplicative percentage modifiers. Never below 1. */
export function applyRoleMaxHp(baseMaxHp: number, modifiers: RoleModifiers): number {
  const raw = (Number.isFinite(baseMaxHp) ? baseMaxHp : 1) + modifiers.maxHpAdd;
  return Math.max(1, raw * modifiers.maxHpMul);
}

export function rolesUnlockedByVictory(grade: string): RoleId[] {
  const unlocked: RoleId[] = ['qa'];
  if (grade === 'sev3') unlocked.push('sre');
  if (grade === 'sev2') unlocked.push('security');
  return unlocked;
}
