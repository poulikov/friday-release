/**
 * Persistent career progression: rank XP, merit achievements and unlockable weapons.
 * Stored defensively in localStorage (browser-local, versioned).
 */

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
    desc: 'Переживи все 10 волн и победи Короля Техдолга',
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
}

const STORAGE_KEY = 'fridayRelease.career.v1';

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
  };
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
      const parsed = JSON.parse(raw) as Partial<CareerData>;
      if (parsed.version !== 1) return defaultCareer();
      const base = defaultCareer();
      const merged: CareerData = { ...base, ...parsed, version: 1 };
      if (!Array.isArray(merged.unlockedWeapons)) merged.unlockedWeapons = ['macro'];
      if (!merged.unlockedWeapons.includes('macro')) merged.unlockedWeapons.push('macro');
      if (!Array.isArray(merged.claimedMerits)) merged.claimedMerits = [];
      if (!Array.isArray(merged.seenThreats)) merged.seenThreats = [];
      // Re-derive unlocked weapons from completed merits in case of partial write
      for (const m of MERITS) {
        if (m.unlockWeapon && m.valueOf(merged) >= m.target && !merged.unlockedWeapons.includes(m.unlockWeapon)) {
          merged.unlockedWeapons.push(m.unlockWeapon);
        }
      }
      if (!this.isWeaponUnlocked(merged.equippedWeapon, merged)) merged.equippedWeapon = 'macro';
      return merged;
    } catch {
      return defaultCareer();
    }
  }

  save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      /* storage unavailable — session still works */
    }
  }

  private isWeaponUnlocked(id: WeaponId, data = this.data): boolean {
    return data.unlockedWeapons.includes(id) || id === 'macro';
  }

  levelInfo(): { level: number; rank: string; xpInto: number; xpNeeded: number; damageBonusPct: number; startHotfixBonus: number } {
    let rem = Math.max(0, this.data.totalXp);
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
    this.data.totalXp += Math.max(0, Math.round(amount));
    const after = this.levelInfo().level;
    return { leveledUp: after > before, newLevel: after };
  }

  checkMerits(): { unlockedMerits: MeritSpec[]; newWeapons: WeaponId[]; levelsGained: number } {
    const unlockedMerits: MeritSpec[] = [];
    const newWeapons: WeaponId[] = [];
    let levelsGained = 0;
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
    };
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