/**
 * Central tuning for «Релиз в пятницу».
 * Top-down world convention: +X is right on screen, -Z is "up/forward" away from camera.
 */

export const COLORS = {
  bg: 0x08121f,
  fog: 0x08121f,
  floor: 0x0e1d2f,
  lime: 0xc6ff3e,
  cyan: 0x33e6dc,
  coral: 0xff4b63,
  orange: 0xffa928,
  magenta: 0xff3fb4,
  cream: 0xf3f7ec,
  yellow: 0xffd43b,
  ice: 0x8ef4ff,
  canary: 0xb6ff4a,
  canaryCore: 0xe8ff8a,
};

export const ARENA_RADIUS = 24;
export const PLAYER_LIMIT = 22.2;
export const MAX_ENEMIES = 72;
export const MAX_BULLETS = 120;
export const MAX_ENEMY_BULLETS = 140;
export const MAX_PICKUPS = 130;
export const MAX_PARTICLES = 340;
export const VICTORY_WAVE = 20;

/** Boss anti-oneshot: diminishing returns, volley cap, sliding DPS limit, damage floor. */
export const BOSS_VOLLEY_HIT_MUL = [1, 0.7, 0.5, 0.4] as const;
export const BOSS_VOLLEY_CAP_RATIO = 0.07;
export const BOSS_DPS_WINDOW_SEC = 3;
export const BOSS_DPS_PER_SEC_RATIO = 0.14;
export const BOSS_DPS_OVERFLOW_MUL = 0.35;
export const BOSS_DAMAGE_FLOOR_RATIO = 0.3;

/** Boss intro, HP phase gates, and phase-shift knockback. */
export const BOSS_INTRO_SEC = 1.4;
export const BOSS_PHASE_SHIFT_SEC = 0.8;
export const BOSS_PHASE2_HP_RATIO = 0.66;
export const BOSS_PHASE3_HP_RATIO = 0.33;
export const BOSS_PHASE2_PAUSE_MUL = 0.8;
export const BOSS_PHASE3_PAUSE_MUL = 0.65;
export const BOSS_PHASE3_SUMMON_BONUS = 2;
export const BOSS_PHASE_KNOCKBACK_RADIUS = 9;
export const BOSS_PHASE_KNOCKBACK_SEC = 0.18;
export const BOSS_PHASE_KNOCKBACK_SPEED = 32;
export const BOSS_FIRST_ATTACK_CD = 2.2;
export const BOSS_RING2_WINDUP_SEC = 0.42;
export const BOSS_CHARGE2_WINDUP_SEC = 0.55;

/** Boss presentation: intro banner, phase lines, HP flash, camera punch, finisher. */
export const BOSS_INTRO_BANNER_SEC = Math.min(3.8, BOSS_INTRO_SEC + 1);
export const BOSS_PHASE_LINE_SEC = 1.8;
export const BOSS_HP_FLASH_SEC = 0.42;
export const BOSS_CAM_PUNCH_SEC = 0.55;
export const BOSS_FINISHER_SEC = 1.2;
export const BOSS_PHASE2_LINE = 'Откатываю релиз!';
export const BOSS_PHASE3_LINE = 'Прод не остановить!';

export type DifficultyId = 'intern' | 'devops' | 'hardcore';

export interface DifficultySpec {
  id: DifficultyId;
  label: string;
  tagline: string;
  hpMul: number;
  dmgMul: number;
  speedMul: number;
  spawnMul: number;
  scoreMul: number;
  playerHp: number;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultySpec> = {
  intern: {
    id: 'intern',
    label: 'Стажёр',
    tagline: 'Мягкий пятничный онбординг',
    hpMul: 0.85,
    dmgMul: 0.68,
    speedMul: 0.9,
    spawnMul: 0.86,
    scoreMul: 0.85,
    playerHp: 125,
  },
  devops: {
    id: 'devops',
    label: 'Девопс',
    tagline: 'Классика: релиз вечером пятницы',
    hpMul: 1,
    dmgMul: 1,
    speedMul: 1,
    spawnMul: 1,
    scoreMul: 1,
    playerHp: 100,
  },
  hardcore: {
    id: 'hardcore',
    label: 'Хардкор',
    tagline: 'git push --force без ревью',
    hpMul: 1.22,
    dmgMul: 1.3,
    speedMul: 1.12,
    spawnMul: 1.2,
    scoreMul: 1.55,
    playerHp: 90,
  },
};

export const WAVE_TITLES: string[] = [
  'Разминка перед деплоем',
  'Дедлайн горит в прямом эфире',
  'Конфликт слияния веток',
  'DDoS на нервную систему',
  'БОСС: Легаси-Монолит проснулся',
  'Кто-то выкатил без тестов',
  'Прод на кофеине и молитвах',
  'Мёрж в main в 23:58',
  'Аудит безопасности пошёл не по плану',
  'БОСС: Король Техдолга наносит ответный удар',
  'Канарейка без страховки',
  'Фича-флаг не отозвался',
  'Роллбэк застрял в пайплайне',
  'Канареечный контур трещит',
  'БОСС: Монолит Продакшна',
  'Production, 18:00',
  'Алерт разбудил дежурного',
  'Постмортем пишется сам',
  'Последний хотфикс до выходных',
  'ФИНАЛ: Техдолг Продакшна',
];

export type UpgradeKey =
  | 'multishot'
  | 'firerate'
  | 'damage'
  | 'maxhp'
  | 'ducks'
  | 'drones'
  | 'freeze'
  | 'rockets'
  | 'magnet'
  | 'dash'
  | 'secondwind'
  | 'speed';

export interface UpgradeSpec {
  key: UpgradeKey;
  name: string;
  tag: string;
  desc: string;
  maxLevel: number;
  accent: 'lime' | 'cyan' | 'orange' | 'coral';
  icon: string;
}

export const UPGRADES: UpgradeSpec[] = [
  {
    key: 'multishot',
    name: 'Полный залп',
    tag: '+1 клавиша за выстрел',
    desc: 'Добавляет клавишу веером. Больше клавиш — быстрее закрываем баги.',
    maxLevel: 4,
    accent: 'lime',
    icon: 'keys',
  },
  {
    key: 'firerate',
    name: 'Оверклок клавиатуры',
    tag: '+20% скорострельность',
    desc: 'Свитчи разгораются: бот жмёт клавиши заметно быстрее.',
    maxLevel: 4,
    accent: 'orange',
    icon: 'zap',
  },
  {
    key: 'damage',
    name: 'Рефакторинг ядра',
    tag: '+28% урон и +12% полёт',
    desc: 'Убрали лишний абстрактный слой. Каждая клавиша бьёт больнее.',
    maxLevel: 4,
    accent: 'coral',
    icon: 'hammer',
  },
  {
    key: 'maxhp',
    name: 'Термокружка кофе',
    tag: '+25 макс. HP, лечит 35',
    desc: 'Кофеиновая перепрошивка брони бота и мгновенная подзарядка нервов.',
    maxLevel: 4,
    accent: 'orange',
    icon: 'coffee',
  },
  {
    key: 'ducks',
    name: 'Резиновые уточки',
    tag: 'Утка вращается рядом и бьёт багов',
    desc: 'Поговорите с багом — и он исчезнет. Каждый уровень добавляет ещё одну утку в орбиту.',
    maxLevel: 4,
    accent: 'lime',
    icon: 'duck',
  },
  {
    key: 'drones',
    name: 'Микросервисы',
    tag: 'Автономный дрон-помощник',
    desc: 'Маленький сервис кружит рядом и самостоятельно обстреливает ближайшие баги.',
    maxLevel: 3,
    accent: 'cyan',
    icon: 'bot',
  },
  {
    key: 'freeze',
    name: 'Карантин на проде',
    tag: '+14% шанс заморозить врага',
    desc: 'Баги зависают в «обновлении Windows» на пару секунд при попадании.',
    maxLevel: 3,
    accent: 'cyan',
    icon: 'snow',
  },
  {
    key: 'rockets',
    name: 'CI/CD конвейер',
    tag: 'Каждая 7-я клавиша — ракета с взрывом',
    desc: 'Автоматический пайплайн выпускает тяжёлый хотфикс с уроном по площади.',
    maxLevel: 3,
    accent: 'coral',
    icon: 'rocket',
  },
  {
    key: 'magnet',
    name: 'VPN-туннель',
    tag: 'Магнит токенов ×1.6 и +20% ценность',
    desc: 'Все бонусы сами пробираются сквозь файрвол прямо к вашему боту.',
    maxLevel: 3,
    accent: 'cyan',
    icon: 'magnet',
  },
  {
    key: 'dash',
    name: 'Git-рывок',
    tag: 'Рывок быстрее на 22% и ударяет сильнее',
    desc: 'Короткая телепортация ветки: меньше откат, больше урона на пути рывка.',
    maxLevel: 3,
    accent: 'lime',
    icon: 'wind',
  },
  {
    key: 'secondwind',
    name: 'Костыль в проде',
    tag: '1 раз за волну спасает от смерти',
    desc: 'Страшно, но работает: смертельный удар откатывается в хотфикс с 35 HP.',
    maxLevel: 1,
    accent: 'coral',
    icon: 'shield',
  },
  {
    key: 'speed',
    name: 'Канбан-спринт',
    tag: '+12% скорость бега и шлейф удачи',
    desc: 'Меньше митингов — быстрее движение по серверной стойке.',
    maxLevel: 3,
    accent: 'lime',
    icon: 'boot',
  },
];

export const CRASH_LINES: Record<string, string> = {
  nullbug: 'NullPointerException: баг оказался не таким пустым (строка 404)',
  deadline: 'DeadlineExceededError: дедлайн настиг вас в 23:59:59',
  merge: 'MergeConflictError: ветка main решила вас не брать',
  ddos: 'PacketLossError: исходящий пакет оказался последним',
  boss: 'LegacyCoreDump: легаси оказалось старше вас и вашего стека',
  shield: 'RiotShieldException: фронтальный щит оказался крепче твоей брони',
  rootkit: 'PrivilegeEscalationError: руткит получил root-доступ к боту',
  bomb: 'ForkBombError: процесс форкнулся так сильно, что уронил соседа',
  overheat: 'ThermalThrottleException: серверный шкаф перегрелся вместе с тобой',
  scanner: 'AutotestScanException: сканер автотестов прошил бота лучом проверки',
  sector: 'CanarySectorException: канареечный сектор пола ушёл в офлайн вместе с ботом',
};