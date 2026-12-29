/**
 * Persistent career progression: rank XP, merit achievements and unlockable weapons.
 * Stored defensively in localStorage (browser-local, versioned).
 */

import {
  DEFAULT_GRADE,
  GRADE_ID_SET,
  harderGrade,
  isGradeId,
  isGradeUnlocked,
  nextGradeId,
  type GradeId,
} from './grades';
import {
  DEFAULT_ROLE,
  ROLE_ID_SET,
  isRoleId,
  type RoleId,
} from './roles';

export type { GradeId };
export type { RoleId };

export type WeaponId = 'macro' | 'laser' | 'plasma' | 'void' | 'rail';

export type BulletStyle = 0 | 1 | 2 | 3 | 4;

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  shortName: string;
  tag: string;
  desc: string;
  tip: string;
  color: string;
  hotkey: string;
  style: BulletStyle;
  baseRate: number;
  baseDamage: number;
  projSpeed: number;
  life: number;
  baseCount: number;
  spread: number;
  pierce: number;
  splash: number;
  ignoreShield: boolean;
  parallel: boolean;
  statBars: { power: number; speed: number; pierce: number };
  meritLabel: string;
  meritTarget: number;
  meritField: 'none' | 'totalKills' | 'bestCombo' | 'bossesKilled' | 'bestWaveEver';
}

export const WEAPONS: WeaponSpec[] = [
  {
    id: 'macro',
    name: 'Клавиатурный макрос',
    shortName: 'Макрос',
    tag: 'Универсальный стартовый бластер',
    desc: 'Надёжно пуляет клавишами с хорошей скоростью. Отличная база под любые апгрейды.',
    tip: 'Сбалансирован против всех целей на ближней и средней дистанции.',
    color: '#c6ff3e',
    hotkey: '1',
    style: 0,
    baseRate: 4.6,
    baseDamage: 21,
    projSpeed: 33,
    life: 1.35,
    baseCount: 1,
    spread: 0.11,
    pierce: 0,
    splash: 0,
    ignoreShield: false,
    parallel: false,
    statBars: { power: 48, speed: 72, pierce: 10 },
    meritLabel: 'Доступно с первого коммита',
    meritTarget: 0,
    meritField: 'none',
  },
  {
    id: 'laser',
    name: 'Лазер код-ревью',
    shortName: 'Лазер',
    tag: 'Скорострельные лучи, пробивающие 3 багов насквозь',
    desc: 'Узкий сверхбыстрый луч выжигает очередь багов одну за другой. Идеален против колонн и дронов.',
    tip: 'Пробивает 3 цели. Против щитоносцев обходи сбоку.',
    color: '#33e6dc',
    hotkey: '2',
    style: 1,
    baseRate: 6.3,
    baseDamage: 17,
    projSpeed: 54,
    life: 0.95,
    baseCount: 1,
    spread: 0.025,
    pierce: 3,
    splash: 0,
    ignoreShield: false,
    parallel: false,
    statBars: { power: 42, speed: 98, pierce: 75 },
    meritLabel: 'Закрыть 100 багов за всю карьеру',
    meritTarget: 100,
    meritField: 'totalKills',
  },
  {
    id: 'plasma',
    name: 'Хот-деплой',
    shortName: 'Хот-деплой',
    tag: 'Плазменная очередь веером с огромным ближним уроном',
    desc: 'Выстреливает залп раскалённых плазменных коммитов. В упор испепеляет любую толпу.',
    tip: 'Заходи в толпу с рывком и выносись плазмой вблизи.',
    color: '#ffa928',
    hotkey: '3',
    style: 2,
    baseRate: 2.9,
    baseDamage: 15,
    projSpeed: 31,
    life: 0.85,
    baseCount: 6,
    spread: 0.125,
    pierce: 0,
    splash: 0,
    ignoreShield: false,
    parallel: false,
    statBars: { power: 92, speed: 52, pierce: 15 },
    meritLabel: 'Собрать комбо 30 багов подряд',
    meritTarget: 30,
    meritField: 'bestCombo',
  },
  {
    id: 'void',
    name: 'Null-бомбардир',
    shortName: 'Null-бомба',
    tag: 'Разрывные ядра с уроном по площади сквозь щиты',
    desc: 'Тяжёлые ядра пустоты взрываются при попадании, накрывая пачки багов и обходя фронтальные щиты.',
    tip: 'Взрывы бьют щитоносцев и дронов вокруг цели.',
    color: '#ff3fb4',
    hotkey: '4',
    style: 3,
    baseRate: 2.3,
    baseDamage: 36,
    projSpeed: 25,
    life: 1.55,
    baseCount: 1,
    spread: 0.04,
    pierce: 0,
    splash: 4.8,
    ignoreShield: true,
    parallel: false,
    statBars: { power: 85, speed: 46, pierce: 65 },
    meritLabel: 'Победить любого босса',
    meritTarget: 1,
    meritField: 'bossesKilled',
  },
  {
    id: 'rail',
    name: 'Root-рейлган',
    shortName: 'Root-луч',
    tag: 'Спаренный рельсотрон: пробивает всю арену и игнорирует щиты',
    desc: 'Двойной луч с root-правами сшивает арену от края до края, снося щиты, руткиты и боссов.',
    tip: 'Медленнее перезарядка — целься так, чтобы цепочка целей легла на одну линию.',
    color: '#ffd43b',
    hotkey: '5',
    style: 4,
    baseRate: 1.85,
    baseDamage: 82,
    projSpeed: 68,
    life: 0.85,
    baseCount: 2,
    spread: 0,
    pierce: 999,
    splash: 0,
    ignoreShield: true,
    parallel: true,
    statBars: { power: 100, speed: 40, pierce: 100 },
    meritLabel: 'Дойти до 8-й волны хотя бы раз',
    meritTarget: 8,
    meritField: 'bestWaveEver',
  },
];

export function getWeaponSpec(id: WeaponId): WeaponSpec {
  return WEAPONS.find((w) => w.id === id) ?? WEAPONS[0];
}

export interface MeritSpec {
  id: string;
  title: string;
  desc: string;
  rewardXp: number;
  target: number;
  unlockWeapon?: WeaponId;
  valueOf: (c: CareerData) => number;
}

export const MERITS: MeritSpec[] = [
  {
    id: 'combo30',
    title: 'Чистый коммит',
    desc: 'Собери серию из 30 убийств без перерыва',
    rewardXp: 300,
    target: 30,
    unlockWeapon: 'plasma',
    valueOf: (c) => c.bestCombo,
  },
  {
    id: 'kills100',
    title: 'Баг-контролер',
    desc: 'Закрой 100 багов за всё время игры',
    rewardXp: 250,
    target: 100,
    unlockWeapon: 'laser',
    valueOf: (c) => c.totalKills,
  },
  {
    id: 'wave3',
    title: 'Первая ночь в проде',
    desc: 'Доберись до 3-й волны в любой смене',
    rewardXp: 120,
    target: 3,
    valueOf: (c) => c.bestWaveEver,
  },
  {
    id: 'boss1',
    title: 'Укротитель легаси',
    desc: 'Победи хотя бы одного босса',
    rewardXp: 400,
    target: 1,
    unlockWeapon: 'void',
    valueOf: (c) => c.bossesKilled,
  },
  {
    id: 'wave8',
    title: 'Глубокая ночь',
    desc: 'Дойди до 8-й волны хотя бы в одной смене',
    rewardXp: 600,
    target: 8,
    unlockWeapon: 'rail',
    valueOf: (c) => c.bestWaveEver,
  },
  {
    id: 'hotfix10',
    title: 'Мастер горячего патча',
    desc: 'Активируй Хотфикс 10 раз',
    rewardXp: 200,
    target: 10,
    valueOf: (c) => c.hotfixesUsed,
  },
  {
    id: 'dash60',
    title: 'Git-ниндзя',
    desc: 'Сделай 60 рывков за всё время',
    rewardXp: 200,
    target: 60,
    valueOf: (c) => c.dashesUsed,
  },
  {
    id: 'coffee12',
    title: 'Кофеиновый совестливый',
    desc: 'Выпей 12 стаканов бонусного кофе',
    rewardXp: 200,
    target: 12,
    valueOf: (c) => c.coffeesUsed,
  },
  {
    id: 'win1',
    title: 'Выживший релиз',
    desc: 'Переживи все 20 волн и победи Техдолг Продакшна',
    rewardXp: 1000,
    target: 1,
    valueOf: (c) => c.totalWins,
  },
  {
    id: 'kills500',
    title: 'Утилизатор продакшна',
    desc: 'Закрой 500 багов суммарно за карьеру',
    rewardXp: 500,
    target: 500,
    valueOf: (c) => c.totalKills,
  },
  {
    id: 'winSev3',
    title: 'Эскалация',
    desc: 'Победи кампанию на грейде SEV-3 «Эскалация»',
    rewardXp: 1200,
    target: 1,
    valueOf: (c) => (c.gradeMedals.includes('sev3') ? 1 : 0),
  },
  {
    id: 'winSev2',
    title: 'Ночной дежурный',
    desc: 'Победи кампанию на грейде SEV-2 «Ночной дежурный»',
    rewardXp: 1500,
    target: 1,
    valueOf: (c) => (c.gradeMedals.includes('sev2') ? 1 : 0),
  },
  {
    id: 'winSev1',
    title: 'Релиз без QA',
    desc: 'Победи кампанию на грейде SEV-1 «Релиз без QA»',
    rewardXp: 2000,
    target: 1,
    valueOf: (c) => (c.gradeMedals.includes('sev1') ? 1 : 0),
  },
];

export interface CareerData {
  version: 1;
  totalXp: number;
  totalKills: number;
  totalRuns: number;
  totalWins: number;
  bossesKilled: number;
  bestCombo: number;
  bestWaveEver: number;
  maxScoreEver: number;
  hotfixesUsed: number;
  dashesUsed: number;
  coffeesUsed: number;
  equippedWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  claimedMerits: string[];
  seenThreats: string[];
  maxUnlockedGrade: GradeId;
  selectedGrade: GradeId;
  gradeMedals: GradeId[];
  bestLoop: number;
  unlockedRoles: RoleId[];
  selectedRole: RoleId;
}

export interface MeritProgressView {
  id: string;
  title: string;
  desc: string;
  rewardXp: number;
  current: number;
  target: number;
  earned: boolean;
  unlockWeapon?: WeaponId;
  unlockWeaponName?: string;
}

export interface CareerView {
  level: number;
  rank: string;
  xpIntoLevel: number;
  xpNeeded: number;
  xpPct: number;
  totalXp: number;
  damageBonusPct: number;
  startHotfixBonus: number;
  unlockedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  medalsEarned: number;
  medalsTotal: number;
  totalKills: number;
  bossesKilled: number;
  bestCombo: number;
  bestWaveEver: number;
  merits: MeritProgressView[];
  maxUnlockedGrade: GradeId;
  selectedGrade: GradeId;
  gradeMedals: GradeId[];
  bestLoop: number;
  unlockedRoles: RoleId[];
  selectedRole: RoleId;
}

const STORAGE_KEY = 'fridayRelease.career.v1';

const WEAPON_IDS = new Set<string>(WEAPONS.map((w) => w.id));
const MERIT_IDS = new Set<string>(MERITS.map((m) => m.id));
const THREAT_IDS = new Set<string>(['k4', 'k5', 'k6', 'vent', 'scanner', 'sector', 'conveyor']);
const GRADE_IDS_ALLOWED = GRADE_ID_SET;
const ROLE_IDS_ALLOWED = ROLE_ID_SET;

const MAX_XP = 1_000_000_000_000;
const MAX_COUNTER = 1_000_000_000;
const MAX_WAVE = 1_000_000;
const MAX_SCORE = 1_000_000_000_000;

export type CareerCounter =
  | 'totalKills'
  | 'totalRuns'
  | 'totalWins'
  | 'bossesKilled'
  | 'hotfixesUsed'
  | 'dashesUsed'
  | 'coffeesUsed';

export type CareerBest = 'bestCombo' | 'bestWaveEver' | 'maxScoreEver' | 'bestLoop';

const MAX_LOOP = 1_000_000;

function defaultCareer(): CareerData {
  return {
    version: 1,
    totalXp: 0,
    totalKills: 0,
    totalRuns: 0,
    totalWins: 0,
    bossesKilled: 0,
    bestCombo: 0,
    bestWaveEver: 1,
    maxScoreEver: 0,
    hotfixesUsed: 0,
    dashesUsed: 0,
    coffeesUsed: 0,
    equippedWeapon: 'macro',
    unlockedWeapons: ['macro'],
    claimedMerits: [],
    seenThreats: [],
    maxUnlockedGrade: DEFAULT_GRADE,
    selectedGrade: DEFAULT_GRADE,
    gradeMedals: [],
    bestLoop: 1,
    unlockedRoles: [DEFAULT_ROLE],
    selectedRole: DEFAULT_ROLE,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Accept only finite numbers; reject strings, null, NaN, Infinity, booleans and negatives. */
function sanitizeNonNegInt(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  const n = Math.floor(value);
  if (n < min) return fallback;
  return n > max ? max : n;
}

function sanitizeIdList<T extends string>(value: unknown, allowed: Set<string>): T[] {
  if (!Array.isArray(value)) return [];
  const out: T[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item === 'string' && allowed.has(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item as T);
    }
  }
  return out;
}

function isWeaponId(value: unknown): value is WeaponId {
  return typeof value === 'string' && WEAPON_IDS.has(value);
}

/** Rebuild a version-1 career object with every field validated and normalized. */
export function sanitizeCareer(input: unknown): CareerData {
  const base = defaultCareer();
  if (!isRecord(input) || input.version !== 1) return base;

  const data: CareerData = {
    version: 1,
    totalXp: sanitizeNonNegInt(input.totalXp, base.totalXp, 0, MAX_XP),
    totalKills: sanitizeNonNegInt(input.totalKills, base.totalKills, 0, MAX_COUNTER),
    totalRuns: sanitizeNonNegInt(input.totalRuns, base.totalRuns, 0, MAX_COUNTER),
    totalWins: sanitizeNonNegInt(input.totalWins, base.totalWins, 0, MAX_COUNTER),
    bossesKilled: sanitizeNonNegInt(input.bossesKilled, base.bossesKilled, 0, MAX_COUNTER),
    bestCombo: sanitizeNonNegInt(input.bestCombo, base.bestCombo, 0, MAX_COUNTER),
    bestWaveEver: sanitizeNonNegInt(input.bestWaveEver, base.bestWaveEver, 1, MAX_WAVE),
    maxScoreEver: sanitizeNonNegInt(input.maxScoreEver, base.maxScoreEver, 0, MAX_SCORE),
    hotfixesUsed: sanitizeNonNegInt(input.hotfixesUsed, base.hotfixesUsed, 0, MAX_COUNTER),
    dashesUsed: sanitizeNonNegInt(input.dashesUsed, base.dashesUsed, 0, MAX_COUNTER),
    coffeesUsed: sanitizeNonNegInt(input.coffeesUsed, base.coffeesUsed, 0, MAX_COUNTER),
    equippedWeapon: 'macro',
    unlockedWeapons: sanitizeIdList<WeaponId>(input.unlockedWeapons, WEAPON_IDS),
    claimedMerits: sanitizeIdList<string>(input.claimedMerits, MERIT_IDS),
    seenThreats: sanitizeIdList<string>(input.seenThreats, THREAT_IDS),
    maxUnlockedGrade: isGradeId(input.maxUnlockedGrade) ? input.maxUnlockedGrade : base.maxUnlockedGrade,
    selectedGrade: DEFAULT_GRADE,
    gradeMedals: sanitizeIdList<GradeId>(input.gradeMedals, GRADE_IDS_ALLOWED),
    bestLoop: sanitizeNonNegInt(input.bestLoop, base.bestLoop, 1, MAX_LOOP),
    unlockedRoles: sanitizeIdList<RoleId>(input.unlockedRoles, ROLE_IDS_ALLOWED),
    selectedRole: DEFAULT_ROLE,
  };

  if (!data.unlockedRoles.includes(DEFAULT_ROLE)) data.unlockedRoles.unshift(DEFAULT_ROLE);

  if (isRoleId(input.selectedRole) && data.unlockedRoles.includes(input.selectedRole)) {
    data.selectedRole = input.selectedRole;
  } else {
    data.selectedRole = DEFAULT_ROLE;
  }

  if (isGradeId(input.selectedGrade) && isGradeUnlocked(input.selectedGrade, data.maxUnlockedGrade)) {
    data.selectedGrade = input.selectedGrade;
  } else {
    data.selectedGrade = DEFAULT_GRADE;
  }

  if (!data.unlockedWeapons.includes('macro')) data.unlockedWeapons.unshift('macro');

  // Re-derive unlocked weapons from completed merits in case of a partial write.
  for (const m of MERITS) {
    if (m.unlockWeapon && m.valueOf(data) >= m.target && !data.unlockedWeapons.includes(m.unlockWeapon)) {
      data.unlockedWeapons.push(m.unlockWeapon);
    }
  }

  if (isWeaponId(input.equippedWeapon) && data.unlockedWeapons.includes(input.equippedWeapon)) {
    data.equippedWeapon = input.equippedWeapon;
  }
  return data;
}

function persistCareer(data: CareerData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* storage unavailable — session still works */
  }
}

export function xpForNextLevel(level: number): number {
  return 180 + level * 70;
}

export function rankName(level: number): string {
  if (level >= 10) return 'Легенда прода';
  if (level >= 8) return 'Архитектор';
  if (level >= 6) return 'Тимлид';
  if (level >= 4) return 'Сеньор';
  if (level >= 2) return 'Мидл';
  return 'Джуниор';
}

export class CareerStore {
  data: CareerData;

  constructor() {
    this.data = this.load();
  }

  private load(): CareerData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultCareer();
      const parsed: unknown = JSON.parse(raw);
      // Unknown future versions stay untouched so a later build can still read them.
      if (!isRecord(parsed) || parsed.version !== 1) return defaultCareer();
      const sanitized = sanitizeCareer(parsed);
      if (JSON.stringify(sanitized) !== raw) persistCareer(sanitized);
      return sanitized;
    } catch {
      return defaultCareer();
    }
  }

  save(): void {
    this.data = sanitizeCareer(this.data);
    persistCareer(this.data);
  }

  private isWeaponUnlocked(id: WeaponId, data = this.data): boolean {
    return data.unlockedWeapons.includes(id) || id === 'macro';
  }

  bump(stat: CareerCounter): void {
    const current = sanitizeNonNegInt(this.data[stat], 0, 0, MAX_COUNTER);
    this.data[stat] = Math.min(MAX_COUNTER, current + 1);
  }

  noteMax(stat: CareerBest, value: number): void {
    const min = stat === 'bestWaveEver' || stat === 'bestLoop' ? 1 : 0;
    const max = stat === 'maxScoreEver' ? MAX_SCORE : stat === 'bestWaveEver' ? MAX_WAVE : stat === 'bestLoop' ? MAX_LOOP : MAX_COUNTER;
    const fallback = stat === 'bestWaveEver' || stat === 'bestLoop' ? 1 : 0;
    const current = sanitizeNonNegInt(this.data[stat], fallback, min, max);
    const next = sanitizeNonNegInt(value, current, min, max);
    this.data[stat] = Math.max(current, next);
  }

  markThreatSeen(key: string): boolean {
    if (!THREAT_IDS.has(key)) return false;
    if (!Array.isArray(this.data.seenThreats)) this.data.seenThreats = [];
    if (this.data.seenThreats.includes(key)) return false;
    this.data.seenThreats.push(key);
    return true;
  }

  levelInfo(): { level: number; rank: string; xpInto: number; xpNeeded: number; damageBonusPct: number; startHotfixBonus: number } {
    let rem = sanitizeNonNegInt(this.data.totalXp, 0, 0, MAX_XP);
    let lvl = 1;
    while (rem >= xpForNextLevel(lvl) && lvl < 99) {
      rem -= xpForNextLevel(lvl);
      lvl++;
    }
    const needed = xpForNextLevel(lvl);
    return {
      level: lvl,
      rank: rankName(lvl),
      xpInto: Math.floor(rem),
      xpNeeded: needed,
      damageBonusPct: Math.min(24, (lvl - 1) * 2),
      startHotfixBonus: Math.min(50, (lvl - 1) * 5),
    };
  }

  isUnlocked(id: WeaponId): boolean {
    return this.isWeaponUnlocked(id);
  }

  equip(id: WeaponId): boolean {
    if (!this.isUnlocked(id)) return false;
    this.data.equippedWeapon = id;
    this.save();
    return true;
  }

  equipNextUnlocked(dir: 1 | -1 = 1): WeaponId {
    const list = WEAPONS.filter((w) => this.isUnlocked(w.id)).map((w) => w.id);
    const idx = list.indexOf(this.data.equippedWeapon);
    const next = list[(idx + dir + list.length) % list.length];
    if (next) this.equip(next);
    return this.data.equippedWeapon;
  }

  addXp(amount: number): { leveledUp: boolean; newLevel: number } {
    const before = this.levelInfo().level;
    const add = typeof amount === 'number' && Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
    const current = sanitizeNonNegInt(this.data.totalXp, 0, 0, MAX_XP);
    this.data.totalXp = Math.min(MAX_XP, current + add);
    const after = this.levelInfo().level;
    return { leveledUp: after > before, newLevel: after };
  }

  checkMerits(): { unlockedMerits: MeritSpec[]; newWeapons: WeaponId[]; levelsGained: number } {
    const unlockedMerits: MeritSpec[] = [];
    const newWeapons: WeaponId[] = [];
    let levelsGained = 0;
    if (!Array.isArray(this.data.claimedMerits)) this.data.claimedMerits = [];
    if (!Array.isArray(this.data.unlockedWeapons)) this.data.unlockedWeapons = ['macro'];
    for (const m of MERITS) {
      if (this.data.claimedMerits.includes(m.id)) continue;
      if (m.valueOf(this.data) >= m.target) {
        this.data.claimedMerits.push(m.id);
        unlockedMerits.push(m);
        const r = this.addXp(m.rewardXp);
        if (r.leveledUp) levelsGained++;
        if (m.unlockWeapon && !this.data.unlockedWeapons.includes(m.unlockWeapon)) {
          this.data.unlockedWeapons.push(m.unlockWeapon);
          newWeapons.push(m.unlockWeapon);
        }
      }
    }
    if (unlockedMerits.length) this.save();
    return { unlockedMerits, newWeapons, levelsGained };
  }

  view(): CareerView {
    const lvl = this.levelInfo();
    const merits = MERITS.map((m) => ({
      id: m.id,
      title: m.title,
      desc: m.desc,
      rewardXp: m.rewardXp,
      current: Math.min(m.target, Math.max(0, m.valueOf(this.data))),
      target: m.target,
      earned: this.data.claimedMerits.includes(m.id),
      unlockWeapon: m.unlockWeapon,
      unlockWeaponName: m.unlockWeapon ? getWeaponSpec(m.unlockWeapon).name : undefined,
    }));
    return {
      level: lvl.level,
      rank: lvl.rank,
      xpIntoLevel: lvl.xpInto,
      xpNeeded: lvl.xpNeeded,
      xpPct: Math.min(100, (lvl.xpInto / lvl.xpNeeded) * 100),
      totalXp: this.data.totalXp,
      damageBonusPct: lvl.damageBonusPct,
      startHotfixBonus: lvl.startHotfixBonus,
      unlockedWeapons: [...this.data.unlockedWeapons],
      equippedWeapon: this.data.equippedWeapon,
      medalsEarned: merits.filter((m) => m.earned).length,
      medalsTotal: merits.length,
      totalKills: this.data.totalKills,
      bossesKilled: this.data.bossesKilled,
      bestCombo: this.data.bestCombo,
      bestWaveEver: this.data.bestWaveEver,
      merits,
      maxUnlockedGrade: this.data.maxUnlockedGrade,
      selectedGrade: this.data.selectedGrade,
      gradeMedals: [...this.data.gradeMedals],
      bestLoop: this.data.bestLoop,
      unlockedRoles: [...this.data.unlockedRoles],
      selectedRole: this.data.selectedRole,
    };
  }

  isGradeOpen(id: GradeId): boolean {
    return isGradeId(id) && isGradeUnlocked(id, this.data.maxUnlockedGrade);
  }

  selectGrade(id: GradeId): boolean {
    if (!this.isGradeOpen(id)) return false;
    this.data.selectedGrade = id;
    this.save();
    return true;
  }

  unlockGrade(id: GradeId): boolean {
    if (!isGradeId(id)) return false;
    const before = this.data.maxUnlockedGrade;
    this.data.maxUnlockedGrade = harderGrade(before, id);
    if (!this.isGradeOpen(this.data.selectedGrade)) this.data.selectedGrade = this.data.maxUnlockedGrade;
    this.save();
    return this.data.maxUnlockedGrade !== before;
  }

  /**
   * Record a campaign victory on `grade`. Endless wins must not call this.
   * Unlocks only the next grade and awards the grade medal once.
   */
  recordCampaignVictory(grade: GradeId): { newlyUnlocked: GradeId | null; medalAwarded: boolean } {
    const played = isGradeId(grade) ? grade : DEFAULT_GRADE;
    if (!Array.isArray(this.data.gradeMedals)) this.data.gradeMedals = [];
    const medalAwarded = !this.data.gradeMedals.includes(played);
    if (medalAwarded) this.data.gradeMedals.push(played);

    let newlyUnlocked: GradeId | null = null;
    const next = nextGradeId(played);
    if (next && !this.isGradeOpen(next) && this.isGradeOpen(played)) {
      this.data.maxUnlockedGrade = harderGrade(this.data.maxUnlockedGrade, next);
      newlyUnlocked = next;
    }
    this.save();
    return { newlyUnlocked, medalAwarded };
  }

  isRoleOpen(id: RoleId): boolean {
    return isRoleId(id) && (id === DEFAULT_ROLE || this.data.unlockedRoles.includes(id));
  }

  selectRole(id: RoleId): boolean {
    if (!this.isRoleOpen(id)) return false;
    this.data.selectedRole = id;
    this.save();
    return true;
  }

  unlockRole(id: RoleId): boolean {
    if (!isRoleId(id)) return false;
    if (!Array.isArray(this.data.unlockedRoles)) this.data.unlockedRoles = [DEFAULT_ROLE];
    if (this.data.unlockedRoles.includes(id)) return false;
    this.data.unlockedRoles.push(id);
    this.save();
    return true;
  }

  resetCareer(): void {
    this.data = defaultCareer();
    this.save();
  }
}

export function weaponUnlockProgress(career: CareerView, w: WeaponSpec): { current: number; target: number } {
  if (w.meritField === 'none') return { current: 1, target: 1 };
  let current = 0;
  if (w.meritField === 'totalKills') current = career.totalKills;
  else if (w.meritField === 'bestCombo') current = career.bestCombo;
  else if (w.meritField === 'bossesKilled') current = career.bossesKilled;
  else if (w.meritField === 'bestWaveEver') current = career.bestWaveEver;
  return { current: Math.min(w.meritTarget, current), target: w.meritTarget };
}