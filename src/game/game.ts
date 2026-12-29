import * as THREE from 'three';
import { GameLoop } from './engine';
import { Input } from './input';
import { AudioSystem, type SfxName } from './audio';
import { CareerStore, WEAPONS, getWeaponSpec, type CareerView, type WeaponId } from './career';
import {
  applyRoleMaxHp,
  getRole,
  isRoleId,
  rolesUnlockedByVictory,
  type RoleId,
  type RoleModifiers,
} from './roles';
import {
  SEV1_ENV_DAMAGE_MUL,
  SEV1_HEAL_MUL,
  SEV2_BOSS_ATTACK_RATE_MUL,
  SEV3_ELITE_FROM_WAVE,
  SEV3_EXTRA_ELITES,
  buildVictoryGoal,
  getGrade,
  isGradeId,
  type GradeId,
  type VictoryGoalView,
} from './grades';
import {
  ARENA_RADIUS,
  BOSS_CAM_PUNCH_SEC,
  BOSS_CHARGE2_WINDUP_SEC,
  BOSS_DAMAGE_FLOOR_RATIO,
  BOSS_DPS_OVERFLOW_MUL,
  BOSS_DPS_PER_SEC_RATIO,
  BOSS_DPS_WINDOW_SEC,
  BOSS_FINISHER_SEC,
  BOSS_FIRST_ATTACK_CD,
  BOSS_HP_FLASH_SEC,
  BOSS_INTRO_BANNER_SEC,
  BOSS_INTRO_SEC,
  BOSS_PHASE2_HP_RATIO,
  BOSS_PHASE2_LINE,
  BOSS_PHASE2_PAUSE_MUL,
  BOSS_PHASE3_HP_RATIO,
  BOSS_PHASE3_LINE,
  BOSS_PHASE3_PAUSE_MUL,
  BOSS_PHASE3_SUMMON_BONUS,
  BOSS_PHASE_KNOCKBACK_RADIUS,
  BOSS_PHASE_KNOCKBACK_SEC,
  BOSS_PHASE_KNOCKBACK_SPEED,
  BOSS_PHASE_LINE_SEC,
  BOSS_PHASE_SHIFT_SEC,
  BOSS_RING2_WINDUP_SEC,
  BOSS_VOLLEY_CAP_RATIO,
  BOSS_VOLLEY_HIT_MUL,
  COLORS,
  CRASH_LINES,
  DIFFICULTIES,
  MAX_BULLETS,
  MAX_ENEMIES,
  MAX_ENEMY_BULLETS,
  MAX_PARTICLES,
  MAX_PICKUPS,
  PLAYER_LIMIT,
  UPGRADES,
  VICTORY_WAVE,
  WAVE_TITLES,
  type DifficultyId,
  type UpgradeKey,
  type UpgradeSpec,
} from './config';
import {
  DEPLOY_ARTIFACT_COUNT,
  DEPLOY_COLLECT_RADIUS,
  DEPLOY_HEAL,
  DEPLOY_HOTFIX,
  INCIDENTS_AUTO_ENABLED,
  INCIDENT_FAIL_TITLE,
  INCIDENT_LABELS,
  INCIDENT_REWARDS,
  INCIDENT_SUCCESS_TITLE,
  INCIDENT_TOKEN_BURST,
  INCIDENT_TOKEN_VALUE,
  PIPELINE_MINI_MAX,
  PIPELINE_MINI_MIN,
  PIPELINE_NODE_RADIUS,
  PIPELINE_SPAWN_INTERVAL,
  SERVICE_HOLD_DURATION,
  SERVICE_ZONE_RADIUS,
  incidentQuotaReached,
  incidentTimerFor,
  isBossWave,
  pickDeployArtifactPoints,
  pickIncidentDelay,
  pickIncidentSpawnPoint,
  pickIncidentType,
  pipelineNodeMaxHp,
  shouldScheduleIncident,
  type IncidentPhase,
  type IncidentType,
} from './incidents';
import {
  AUTOCOMPLETE_SHOT_COUNT,
  CANARY_VOLLEY_POOL,
  CANARY_ZONE_DAMAGE,
  CANARY_ZONE_LIFETIME,
  CANARY_ZONE_MAX,
  CANARY_ZONE_RADIUS,
  CANARY_ZONE_TICK,
  DUCK_BLAST_COOLDOWN,
  DUCK_BLAST_RADIUS,
  EVOLUTIONS,
  RAIL_BRANCH_COUNT,
  RAIL_BRANCH_RANGE,
  RAIL_BRANCH_TARGET_RANGE,
  STATIC_ANALYZER_FREEZE_DURATION,
  getEvolutionById,
  getEvolutionForUpgrade,
  getEvolutionForWeapon,
  getEvolutionProgress,
  isEvolutionActive,
  isEvolutionUnlockMet,
  type EvolutionDefinition,
  type EvolutionId,
} from './evolutions';
import {
  DEAL_PICK_HEAL,
  DEALS,
  DEFAULT_DASH_CHARGES,
  FRIDAY_EVENING_SHARD_MUL,
  FRIDAY_EVENING_VENT_INTERVAL_MUL,
  LEGACY_CRUTCH_DASH_CHARGES,
  LEGACY_CRUTCH_ELITE_COUNT,
  PROD_CREDIT_BOSS_ELITES,
  PROD_CREDIT_BOSS_HP_MUL,
  PROD_CREDIT_EXTRA_PICKS,
  PROD_CREDIT_QUOTA_MUL,
  PROD_CREDIT_REGULAR_ELITES,
  UNTESTED_DAMAGE_MUL,
  UNTESTED_MAX_HP_PENALTY,
  UNTESTED_MIN_HP,
  UNTESTED_MIN_MAX_HP,
  getDealById,
  isLegacyCrutchEliteWave,
  listRemainingDeals,
  pickDealToOffer,
  prodCreditPaybackWave,
  rerollCostForCount,
  shouldOfferDealAfterWave,
  type DealDefinition,
  type DealId,
} from './deals';
import {
  buildBossRig,
  buildCanaryZoneDiscGeometry,
  buildCanaryZoneFlameGeometry,
  buildCanaryZoneRingGeometry,
  buildCoffeeGeometry,
  buildCompanionDroneGeometry,
  buildDeployArtifactGeometry,
  buildDroneEnemyGeometry,
  buildDuckGeometry,
  buildEnemyBulletGeometry,
  applyEnvironmentTheme,
  buildEnvironment,
  buildGateGeometry,
  buildKeycapGeometry,
  buildProdColumnGeometry,
  buildServerRackGeometry,
  buildMergeGeometry,
  buildNullBugGeometry,
  buildPipelineNodeGeometry,
  buildPlayerRig,
  buildRunnerGeometry,
  buildShardGeometry,
  buildShieldBugGeometry,
  buildRootkitGeometry,
  buildBombBugGeometry,
  makeBlobShadowTexture,
  updateEnvironment,
  type BossRig,
  type EnvironmentRig,
  type PlayerRig,
} from './models';
import {
  BOSS_COVER_RADIUS,
  CONVEYOR_INTERVAL,
  CONVEYOR_WARN_DURATION,
  COVER_SPAWN_CLEARANCE,
  ENEMY_BULLET_COVER_RADIUS,
  GATE_ENTER_RADIUS,
  GATE_TIMEOUT,
  GATES,
  PLAYER_COVER_RADIUS,
  SCANNER_ACTIVE_DURATION,
  SCANNER_DAMAGE,
  SCANNER_INTERVAL,
  SCANNER_WARN_DURATION,
  SECTOR_ACTIVE_DURATION,
  SECTOR_DAMAGE,
  SECTOR_INTERVAL,
  SECTOR_TICK,
  SECTOR_WARN_DURATION,
  STAGE_TRANSITION_DURATION,
  URGENT_PATCH_HP_MUL,
  URGENT_PATCH_SPAWN_INTERVAL_MUL,
  conveyorPush,
  coversForStage,
  bossNameForWave,
  firstScannerDelayForWave,
  gateHudEffectLabel,
  gatePauseEffectLabel,
  getGate,
  getStage,
  isFirstWaveOfStage,
  isGateId,
  isStageId,
  lerpStageTheme,
  localWaveForWave,
  loopDamageMul,
  loopForWave,
  loopHpMul,
  loopHudLabel,
  loopReleaseName,
  loopSpawnIntervalMul,
  nearestGate,
  nextStageAfterWave,
  pickDisabledSector,
  pickScannerBeam,
  placeGates,
  pointHitsAnyCover,
  pointHitsScannerBeam,
  resolveCoverCollision,
  sectorIndexAt,
  shouldOpenGatesAfterWave,
  stageHudLabel,
  stageIdForWave,
  stageOrdinal,
  stageWaveRangeLabel,
  steerAroundCovers,
  waveForLoopLocal,
  type ConveyorLane,
  type CoverObstacle,
  type GateId,
  type GatePlacement,
  type ScannerBeam,
  type StageId,
  type StageVisualTheme,
} from './stages';

export type ScreenState = 'title' | 'playing' | 'paused' | 'upgrade' | 'gameover' | 'victory';

export interface BannerInfo {
  id: number;
  title: string;
  subtitle: string;
  tone: 'lime' | 'coral' | 'cyan';
}

export interface HudIncident {
  type: IncidentType;
  title: string;
  progressText: string;
  rewardText: string;
  timeRatio: number;
  phase: IncidentPhase;
}

export interface HudWeaponEvolution {
  upgradeKey: UpgradeKey;
  upgradeName: string;
  level: number;
  maxLevel: number;
  unlocked: boolean;
  evolutionId: EvolutionId;
  evolutionName: string;
  shortDescription: string;
}

export interface HudUpgradeHint {
  key: UpgradeKey;
  towardsEvolution: boolean;
  unlocksEvolution: boolean;
  evolutionName: string | null;
  level: number;
  maxLevel: number;
}

export type HudChoiceCard =
  | { kind: 'upgrade'; upgrade: UpgradeSpec }
  | { kind: 'deal'; deal: DealDefinition };

export interface HudDealDebt {
  id: DealId;
  paybackWave: number;
  applied: boolean;
  active: boolean;
}

export interface HudGradeOption {
  id: GradeId;
  sev: string;
  name: string;
  rule: string;
  unlockHint: string;
  unlocked: boolean;
  selected: boolean;
}

export interface HudRoleOption {
  id: RoleId;
  name: string;
  perk: string;
  tradeoff: string;
  unlockHint: string;
  unlocked: boolean;
  selected: boolean;
}

export interface HudRoleUnlock {
  id: RoleId;
  name: string;
  perk: string;
  tradeoff: string;
}

export interface HudSnapshot {
  state: ScreenState;
  difficulty: DifficultyId;
  gradeId: GradeId;
  gradeSev: string;
  gradeName: string;
  gradeRule: string;
  grades: HudGradeOption[];
  victoryGoal: VictoryGoalView | null;
  roleId: RoleId;
  roleName: string;
  rolePerk: string;
  roleTradeoff: string;
  roles: HudRoleOption[];
  victoryRoleUnlocks: HudRoleUnlock[];
  score: number;
  bestScore: number;
  bestWave: number;
  combo: number;
  comboMult: number;
  comboPct: number;
  hp: number;
  maxHp: number;
  hotfix: number;
  dashPct: number; // 0 = ready, 1 = full cooldown remaining
  wave: number;
  waveTitle: string;
  loop: number;
  localWave: number;
  loopLabel: string;
  victoryWave: number;
  waveProgress: number;
  killsInWave: number;
  waveQuota: number;
  bossActive: boolean;
  bossHpPct: number;
  bossName: string;
  bossIntro: boolean;
  bossPhase: number;
  bossInvulnerable: boolean;
  bossInvulnLabel: string | null;
  bossPhaseFlash: boolean;
  bossLine: string | null;
  bossFinisher: boolean;
  endless: boolean;
  banner: BannerInfo | null;
  hint: string | null;
  upgrades: UpgradeSpec[];
  upgradeLevels: Partial<Record<UpgradeKey, number>>;
  stats: { kills: number; maxCombo: number; timeSec: number; shotsFired: number };
  crashReason: string;
  crashKiller: string;
  isNewBest: boolean;
  muted: boolean;
  quality: 'high' | 'low';
  fps: number;
  drawCalls: number;
  triangles: number;
  weaponId: WeaponId;
  weaponName: string;
  weaponColor: string;
  weaponTip: string;
  unlockedWeapons: WeaponId[];
  career: CareerView;
  runXpEarned: number;
  runUnlocks: string[];
  nextWaveThreats: { text: string; fresh: boolean }[];
  bonusUpgrade: boolean;
  incident: HudIncident | null;
  weaponEvolution: HudWeaponEvolution | null;
  upgradeHints: HudUpgradeHint[];
  unlockedEvolutions: WeaponId[];
  tokenWallet: number;
  takenDeals: DealId[];
  choiceCards: HudChoiceCard[];
  rerollCost: number;
  rerollAvailable: boolean;
  rerollCount: number;
  debts: HudDealDebt[];
  dashCharges: number;
  dashMaxCharges: number;
  creditUpgrade: boolean;
  stageId: StageId;
  stageName: string;
  stageOrdinal: number;
  stageStartWave: number;
  stageEndWave: number | null;
  stageRule: string;
  stageHudLabel: string;
  stageWaveRange: string;
  environmentObjects: HudEnvironmentObject[];
  gatePhase: boolean;
  gates: HudGate[];
  selectedGate: GateId | null;
  activeGateEffect: GateId | null;
  freeReroll: boolean;
  gateEffectLabel: string | null;
  pauseGateEffect: string | null;
  nextWaveOpensGates: boolean;
}

export interface HudEnvironmentObject {
  kind: 'rack' | 'column' | 'scanner' | 'sector' | 'conveyor';
  x: number;
  z: number;
  active: boolean;
  warning: boolean;
}

export interface HudGate {
  id: GateId;
  name: string;
  x: number;
  z: number;
}

interface ThermalVent {
  active: boolean;
  x: number;
  z: number;
  radius: number;
  state: 0 | 1; // 0 warning, 1 erupting
  timer: number;
  duration: number;
  tickCd: number;
}

interface PendingBombBlast {
  x: number;
  z: number;
  radius: number;
  enemyDmg: number;
  playerDmg: number;
  bossDmg: number;
  color: number;
  fromPlayer: boolean;
}

interface Enemy {
  kind: number; // 0 null, 1 runner, 2 merge, 3 drone
  x: number;
  z: number;
  prevX: number;
  prevZ: number;
  vx: number;
  vz: number;
  lx: number;
  lz: number;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  damage: number;
  scale: number;
  isMini: boolean;
  angle: number;
  prevAngle: number;
  state: number; // runner: 0 chase, 1 windup, 2 lunge
  timer: number;
  shootCd: number;
  freezeTimer: number;
  hitFlash: number;
  touchCd: number;
  orbCd: number;
  dashStamp: number;
  score: number;
  seed: number;
  champion: boolean;
  lastBulletUid: number;
  blockCd: number;
  alive: boolean;
  debugAnchorX: number | null;
  debugAnchorZ: number | null;
}

interface Bullet {
  x: number;
  z: number;
  prevX: number;
  prevZ: number;
  vx: number;
  vz: number;
  life: number;
  damage: number;
  radius: number;
  isRocket: boolean;
  fromDrone: boolean;
  spin: number;
  uid: number;
  pierce: number;
  splash: number;
  ignoreShield: boolean;
  style: number;
  volleyId: number;
  volleyIndex: number;
  canBranch: boolean;
  branchedMask: number;
  isBranch: boolean;
  alive: boolean;
}

interface BurningZone {
  active: boolean;
  x: number;
  z: number;
  radius: number;
  life: number;
  maxLife: number;
  tickCd: number;
  spawnSeq: number;
}

interface PlasmaVolley {
  id: number;
  remaining: number;
  placed: boolean;
  firstUid: number;
  firstEndX: number;
  firstEndZ: number;
  firstEnded: boolean;
  alive: boolean;
}

interface BossDamageCalc {
  originalDamage: number;
  volleyId: number;
  volleyHitIndex: number;
  diminishingMul: number;
  volleyCapTriggered: boolean;
  dpsLimitTriggered: boolean;
  finalDamage: number;
}

interface BossDpsSample {
  t: number;
  amount: number;
}

interface BossVolleyState {
  hits: number;
  damage: number;
}

interface EnemyBullet {
  x: number;
  z: number;
  prevX: number;
  prevZ: number;
  vx: number;
  vz: number;
  life: number;
  damage: number;
  fromBoss: boolean;
  alive: boolean;
}

interface Pickup {
  kind: number; // 0 shard, 1 coffee
  x: number;
  z: number;
  prevX: number;
  prevZ: number;
  vx: number;
  vz: number;
  life: number;
  value: number;
  alive: boolean;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  r: number;
  g: number;
  b: number;
  alive: boolean;
}

interface Portal {
  active: boolean;
  x: number;
  z: number;
  kind: number; // 0..3 enemy, 99 boss
  timer: number;
  duration: number;
}

interface Label {
  active: boolean;
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface ShockRing {
  mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  active: boolean;
  t: number;
  duration: number;
  maxR: number;
}

const K_NULL = 0;
const K_RUNNER = 1;
const K_MERGE = 2;
const K_DRONE = 3;
const K_SHIELD = 4;
const K_ROOTKIT = 5;
const K_BOMB = 6;
const ENEMY_CAPS = [MAX_ENEMIES, 36, 24, 32, 28, 24, 20];

function readNum(key: string, fallback: number): number {
  try {
    const v = Number(localStorage.getItem('fridayRelease.' + key));
    return Number.isFinite(v) && v >= 0 ? v : fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key: string, value: string | number): void {
  try {
    localStorage.setItem('fridayRelease.' + key, String(value));
  } catch {
    /* storage unavailable */
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

function readDifficulty(): DifficultyId {
  try {
    const v = localStorage.getItem('fridayRelease.difficulty');
    if (v === 'intern' || v === 'devops' || v === 'hardcore') return v;
  } catch {
    /* ignore */
  }
  return 'devops';
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const releasedCanvases = new WeakSet<HTMLCanvasElement>();

function queryFlagEnabled(name: string): boolean {
  return new URLSearchParams(window.location.search).get(name) === '1';
}

function shouldPreserveDrawingBuffer(): boolean {
  return queryFlagEnabled('verify') || queryFlagEnabled('preserveDrawingBuffer');
}

function reviveGameCanvas(canvas: HTMLCanvasElement): HTMLCanvasElement {
  let target = canvas;
  if (!target.isConnected && target.id) {
    const live = document.getElementById(target.id);
    if (live instanceof HTMLCanvasElement) target = live;
  }
  if (!releasedCanvases.has(target)) return target;

  // A canvas keeps a lost WebGL context after forceContextLoss(); reuse requires a fresh node.
  const next = target.cloneNode(false) as HTMLCanvasElement;
  next.width = target.width;
  next.height = target.height;
  if (target.parentNode) target.replaceWith(next);
  releasedCanvases.delete(target);
  return next;
}

export class FridayGame {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private loop: GameLoop;
  private input: Input;
  audio = new AudioSystem();
  private canvas: HTMLCanvasElement;
  private overlay: HTMLCanvasElement | null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  private raycaster = new THREE.Raycaster();
  private aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.8);
  private ndc = new THREE.Vector2();
  private aimPoint = new THREE.Vector3(0, 0.8, -6);
  private tmpVec = new THREE.Vector3();
  private dummy = new THREE.Object3D();
  private tmpColor = new THREE.Color();

  private env: EnvironmentRig;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private stageId: StageId = 'dev';
  private stageFromTheme: StageVisualTheme = getStage('dev').visualTheme;
  private stageToTheme: StageVisualTheme = getStage('dev').visualTheme;
  private stageAppliedTheme: StageVisualTheme = getStage('dev').visualTheme;
  private stageTransitionElapsed = STAGE_TRANSITION_DURATION;
  private stageTransitionActive = false;
  private covers: CoverObstacle[] = [];
  private rackCoverMesh: THREE.InstancedMesh;
  private columnCoverMesh: THREE.InstancedMesh;
  private scannerWarnMesh: THREE.Mesh;
  private scannerBeamMesh: THREE.Mesh;
  private sectorMeshes: THREE.Mesh[] = [];
  private conveyorMeshes: THREE.Mesh[] = [];
  private gateMeshes: THREE.Mesh[] = [];
  private gatePhase = false;
  private gates: GatePlacement[] = [];
  private selectedGate: GateId | null = null;
  private activeGateEffect: GateId | null = null;
  private freeReroll = false;
  private gateTimer = 0;
  private gateBonusUpgradePick = false;
  private scannerCd = 0;
  private scannerPhase: 'idle' | 'warn' | 'active' = 'idle';
  private scannerTimer = 0;
  private scannerBeam: ScannerBeam | null = null;
  private scannerHitThisPass = false;
  private sectorCd = 0;
  private sectorPhase: 'idle' | 'warn' | 'active' = 'idle';
  private sectorTimer = 0;
  private sectorIndex = -1;
  private lastSectorIndex: number | null = null;
  private sectorTickCd = 0;
  private conveyorLanes: ConveyorLane[] = [
    { axis: 'x', dir: 1, warning: false },
    { axis: 'z', dir: 1, warning: false },
  ];
  private conveyorTimers = [CONVEYOR_INTERVAL, CONVEYOR_INTERVAL];
  private playerRig: PlayerRig;
  private bossRig: BossRig;
  private duckMeshes: THREE.Mesh[] = [];
  private droneMeshes: THREE.Mesh[] = [];
  private duckMat: THREE.MeshStandardMaterial | null = null;
  private droneMat: THREE.MeshStandardMaterial | null = null;
  private canaryRingMesh: THREE.InstancedMesh;
  private canaryDiscMesh: THREE.InstancedMesh;
  private canaryFlameMesh: THREE.InstancedMesh;
  private enemyMeshes: THREE.InstancedMesh[] = [];
  private bulletMesh: THREE.InstancedMesh;
  private beamMesh: THREE.InstancedMesh;
  private orbMesh: THREE.InstancedMesh;
  private hazardRingMesh: THREE.InstancedMesh;
  private hazardDiscMesh: THREE.InstancedMesh;
  private ventJetMesh: THREE.InstancedMesh;
  private enemyBulletMesh: THREE.InstancedMesh;
  private shardMesh: THREE.InstancedMesh;
  private coffeeMesh: THREE.InstancedMesh;
  private particleMesh: THREE.InstancedMesh;
  private shadowMesh: THREE.InstancedMesh;
  private portalRingMesh: THREE.InstancedMesh;
  private portalCoreMesh: THREE.InstancedMesh;
  private laneMesh: THREE.InstancedMesh;
  private shockRings: ShockRing[] = [];

  // Pools + dense active lists
  private enemyPool: Enemy[] = [];
  private enemies: Enemy[] = [];
  private bulletPool: Bullet[] = [];
  private bullets: Bullet[] = [];
  private eBulletPool: EnemyBullet[] = [];
  private eBullets: EnemyBullet[] = [];
  private pickupPool: Pickup[] = [];
  private pickups: Pickup[] = [];
  private particlePool: Particle[] = [];
  private particles: Particle[] = [];
  private portals: Portal[] = [];
  private labels: Label[] = [];
  private nextLabel = 0;

  // Run state
  private _state: ScreenState = 'title';
  private difficulty: DifficultyId = readDifficulty();
  private runGrade: GradeId = 'sev4';
  private runRole: RoleId = 'developer';
  private victoryGoal: VictoryGoalView | null = null;
  private victoryRoleUnlocks: HudRoleUnlock[] = [];
  private quality: 'high' | 'low' = ((): 'high' | 'low' => {
    try {
      return localStorage.getItem('fridayRelease.quality') === 'low' ? 'low' : 'high';
    } catch {
      return 'high';
    }
  })();
  private autoDegraded = false;
  private seedRng = mulberry32(12345);
  private ambientTime = 0;
  private prevAmbientTime = 0;
  private renderAlpha = 1;
  private prevPx = 0;
  private prevPz = 0;
  private prevAimAngle = 0;
  private prevBossX = 0;
  private prevBossZ = 0;
  private prevBossAngle = 0;
  private camBase = new THREE.Vector3();
  private camBaseReady = false;
  private runTime = 0;
  private hudEmitTimer = 0;
  private bannerTimer = 0;
  private bannerId = 1;
  private bannerData: BannerInfo | null = null;
  private hintText: string | null = null;

  private score = 0;
  private bestScore = readNum('bestScore', 0);
  private bestWave = readNum('bestWave', 0);
  private isNewBest = false;
  private wave = 1;
  private endless = false;
  private waveQuota = 25;
  private killsInWave = 0;
  private spawnedCount = 0;
  private spawnTimer = 0;
  private waveSpawnDelay = 1.2;
  private bossSpawned = false;
  private minionTimer = 4;
  private winCountedRun = false;

  private hp = 100;
  private maxHp = 100;
  private hotfix = 30;
  private combo = 0;
  private comboTimer = 0;
  private maxCombo = 0;
  private killsTotal = 0;
  private shotsFired = 0;

  // Player physics & timers
  private px = 0;
  private pz = 0;
  private pvx = 0;
  private pvz = 0;
  private aimAngle = 0;
  private fireCd = 0;
  private debugFireLocked = false;
  private lastPlayerShotDamage = 0;
  private debugSingleVolley = false;
  private shotCounter = 0;
  private invuln = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashCharges = DEFAULT_DASH_CHARGES;
  private dashDirX = 0;
  private dashDirZ = -1;
  private dashCounter = 0;
  private gunRecoil = 0;
  private hurtFlash = 0;
  private shake = 0;
  private camPunch = 0;
  private hitStop = 0;
  private droneShootCd = 0;
  private sprintTrailCd = 0;
  private secondWindReady = false;

  // Boss runtime
  private bossActive = false;
  private bossX = 0;
  private bossZ = 0;
  private bossHp = 1;
  private bossMaxHp = 1;
  private bossState: 'idle' | 'windupRing' | 'windupRing2' | 'windupCharge' | 'charge' | 'summon' | 'recover' = 'idle';
  private bossTimer = 0;
  private bossCd = 1.5;
  private bossAngle = 0;
  private bossChargeX = 0;
  private bossChargeZ = 0;
  private bossAttackIdx = 0;
  private bossHitFlash = 0;
  private bossFreeze = 0;
  private bossName = 'Легаси-Монолит';
  private bossIntroTimer = 0;
  private bossPhase = 1;
  private bossPhaseShiftTimer = 0;
  private bossChargesLeft = 0;
  private bossKnockX = 0;
  private bossKnockZ = 0;
  private bossKnockTimer = 0;
  private bossHpFlash = 0;
  private bossLine: string | null = null;
  private bossLineTimer = 0;
  private bossFinisherTimer = 0;

  private upgrades: Partial<Record<UpgradeKey, number>> = {};
  private unlockedEvolutions = new Set<EvolutionId>();
  private takenDeals = new Set<DealId>();
  private tokenWallet = 0;
  private tokensSpent = 0;
  private currentChoices: HudChoiceCard[] = [];
  private upgradeRerolls = 0;
  private upgradeScreenOffersDeal = false;
  private creditUpgradePicksRemaining = 0;
  private prodCreditPaybackAt = 0;
  private prodCreditPaybackApplied = false;
  private crashReason = '';
  private crashKiller = '';

  private fps = 60;
  private frameCounter = 0;
  private fpsAccum = 0;
  private lowFpsTime = 0;
  private listeners = new Set<(s: HudSnapshot) => void>();
  private disposed = false;
  private unsubResize: () => void;
  private unsubVisibility: () => void;
  private lastWaveSpawnedInfo = '';

  // Persistent career, unlockable weapons & escalating hazards
  career = new CareerStore();
  private careerDamageMul = 1;
  private runXpEarned = 0;
  private runUnlocks: string[] = [];
  private careerSaveTimer = 4;
  private bulletUidSeq = 1;
  private bossLastBulletUid = 0;
  private vents: ThermalVent[] = [];
  private ventSpawnTimer = 8;
  private incidentPhase: IncidentPhase = 'idle';
  private incidentType: IncidentType | null = null;
  private incidentTimer = 0;
  private incidentDelay = 0;
  private incidentWaveElapsed = 0;
  private incidentSpawnX = 0;
  private incidentSpawnZ = 0;
  private incidentsAutoEnabled = INCIDENTS_AUTO_ENABLED;
  private bonusUpgradeQueued = false;
  private bonusUpgradePick = false;
  private pendingElitePenalty = false;
  private elitePenaltyAppliedThisWave = false;
  private lastNormalIncidentType: IncidentType | null = null;
  private incidentHoldProgress = 0;
  private pipelineHp = 0;
  private pipelineMaxHp = 0;
  private pipelineSpawnCd = 0;
  private pipelineLastBulletUid = 0;
  private pipelineHitFlash = 0;
  private incidentArtifacts: { x: number; z: number; collected: boolean }[] = [];
  private incidentMeshes: THREE.Object3D[] = [];
  private serviceFillMesh: THREE.Mesh | null = null;
  private pipelineNodeMesh: THREE.Mesh | null = null;
  private deployArtifactMeshes: (THREE.Mesh | null)[] = [];
  private deployArtifactRings: (THREE.Mesh | null)[] = [];
  private pipelineHitUids = new Set<number>();
  private lastIncidentSfx: SfxName | null = null;
  private incidentSfxLog: SfxName[] = [];
  private incidentIndicator = {
    visible: false,
    x: 0,
    y: 0,
    angle: 0,
    targetX: 0,
    targetY: 0,
    targetOnScreen: false,
  };
  private pendingBombBlasts: PendingBombBlast[] = [];
  private pendingBanners: { title: string; sub: string; tone: 'lime' | 'coral' | 'cyan' }[] = [];
  private burningZones: BurningZone[] = [];
  private plasmaVolleys: PlasmaVolley[] = [];
  private nextVolleyId = 1;
  private nextZoneSeq = 1;
  private bossVolleyHits = new Map<number, BossVolleyState>();
  private bossDpsSamples: BossDpsSample[] = [];
  private lastBossDamageCalc: BossDamageCalc | null = null;
  private duckBlastCd = [0, 0, 0, 0];
  private onBeforeUnload = () => { this.career.save(); };

  constructor(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement | null) {
    canvas = reviveGameCanvas(canvas);
    this.canvas = canvas;
    this.overlay = overlay;
    if (overlay) this.ctx2d = overlay.getContext('2d');
    this.runGrade = this.career.data.selectedGrade;
    this.runRole = this.career.data.selectedRole;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      preserveDrawingBuffer: shouldPreserveDrawingBuffer(),
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    const devTheme = getStage('dev').visualTheme;
    this.scene.background = new THREE.Color(devTheme.background);
    this.scene.fog = new THREE.FogExp2(devTheme.fog, devTheme.fogDensity);
    this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.5, 220);

    this.hemiLight = new THREE.HemisphereLight(devTheme.hemiSky, devTheme.hemiGround, devTheme.hemiIntensity);
    this.scene.add(this.hemiLight);
    this.keyLight = new THREE.DirectionalLight(devTheme.keyColor, devTheme.keyIntensity);
    this.keyLight.position.set(12, 26, 10);
    this.scene.add(this.keyLight);
    this.rimLight = new THREE.DirectionalLight(devTheme.rimLightColor, devTheme.rimLightIntensity);
    this.rimLight.position.set(-14, 14, -16);
    this.scene.add(this.rimLight);

    this.env = buildEnvironment('dev');
    this.scene.add(this.env.group);
    this.rackCoverMesh = this.makeInstanced(
      buildServerRackGeometry(),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.28, emissive: 0x123018, emissiveIntensity: 0.35 }),
      4,
    );
    this.columnCoverMesh = this.makeInstanced(
      buildProdColumnGeometry(),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.32, emissive: 0x3a0810, emissiveIntensity: 0.55 }),
      4,
    );
    this.scannerWarnMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: 0xd4ff4a, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.scannerWarnMesh.rotation.x = -Math.PI / 2;
    this.scannerWarnMesh.visible = false;
    this.scene.add(this.scannerWarnMesh);
    this.scannerBeamMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: 0xf4ffe0, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    this.scannerBeamMesh.rotation.x = -Math.PI / 2;
    this.scannerBeamMesh.visible = false;
    this.scene.add(this.scannerBeamMesh);
    for (let i = 0; i < 4; i++) {
      const geo = new THREE.CircleGeometry(ARENA_RADIUS, 28, (i * Math.PI) / 2 - Math.PI / 4, Math.PI / 2);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
      );
      mesh.position.y = 0.04;
      mesh.visible = false;
      this.scene.add(mesh);
      this.sectorMeshes.push(mesh);
    }
    for (let i = 0; i < 2; i++) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(i === 0 ? ARENA_RADIUS * 2 : 4, i === 0 ? 4 : ARENA_RADIUS * 2),
        new THREE.MeshBasicMaterial({ color: 0xffd43b, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.05;
      mesh.visible = false;
      this.scene.add(mesh);
      this.conveyorMeshes.push(mesh);
    }
    const gateGeo = buildGateGeometry();
    for (let i = 0; i < 2; i++) {
      const mesh = new THREE.Mesh(
        gateGeo,
        new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.32,
          metalness: 0.25,
          emissive: i === 0 ? 0xff4b63 : 0xc6ff3e,
          emissiveIntensity: 0.85,
          transparent: true,
          opacity: 0.95,
        }),
      );
      mesh.visible = false;
      this.scene.add(mesh);
      this.gateMeshes.push(mesh);
    }
    this.resetStageToDev();

    for (let i = 0; i < 12; i++) {
      this.vents.push({ active: false, x: 0, z: 0, radius: 3, state: 0, timer: 0, duration: 1.75, tickCd: 0 });
    }

    this.playerRig = buildPlayerRig();
    this.scene.add(this.playerRig.root);
    this.bossRig = buildBossRig();
    this.scene.add(this.bossRig.root);

    // Pools & instanced meshes
    const enemyGeos = [buildNullBugGeometry(), buildRunnerGeometry(), buildMergeGeometry(), buildDroneEnemyGeometry(), buildShieldBugGeometry(), buildRootkitGeometry(), buildBombBugGeometry()];
    const enemyCaps = ENEMY_CAPS;
    for (let k = 0; k < 7; k++) {
      const m = new THREE.InstancedMesh(
        enemyGeos[k],
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.12, emissive: 0x12030a, emissiveIntensity: 0.6 }),
        enemyCaps[k],
      );
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.count = 0;
      // Initialize instanceColor buffer
      m.setColorAt(0, new THREE.Color(1, 1, 1));
      this.scene.add(m);
      this.enemyMeshes.push(m);
    }

    this.bulletMesh = this.makeInstanced(buildKeycapGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true }), MAX_BULLETS);
    this.beamMesh = this.makeInstanced(
      new THREE.BoxGeometry(0.3, 0.28, 2.2),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
      MAX_BULLETS,
    );
    this.orbMesh = this.makeInstanced(
      new THREE.IcosahedronGeometry(0.52, 1),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      MAX_BULLETS,
    );
    const hzRingGeo = new THREE.RingGeometry(0.92, 1, 44);
    hzRingGeo.rotateX(-Math.PI / 2);
    this.hazardRingMesh = this.makeInstanced(
      hzRingGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      110,
    );
    const hzDiscGeo = new THREE.CircleGeometry(1, 36);
    hzDiscGeo.rotateX(-Math.PI / 2);
    this.hazardDiscMesh = this.makeInstanced(
      hzDiscGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      110,
    );
    const jetGeo = new THREE.CylinderGeometry(0.65, 1, 1, 12, 1, true);
    jetGeo.translate(0, 0.5, 0);
    this.ventJetMesh = this.makeInstanced(
      jetGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      12,
    );
    this.canaryRingMesh = this.makeInstanced(
      buildCanaryZoneRingGeometry(),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      CANARY_ZONE_MAX,
    );
    this.canaryDiscMesh = this.makeInstanced(
      buildCanaryZoneDiscGeometry(),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      CANARY_ZONE_MAX,
    );
    this.canaryFlameMesh = this.makeInstanced(
      buildCanaryZoneFlameGeometry(),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      CANARY_ZONE_MAX,
    );
    this.enemyBulletMesh = this.makeInstanced(buildEnemyBulletGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true }), MAX_ENEMY_BULLETS);
    this.shardMesh = this.makeInstanced(buildShardGeometry(), new THREE.MeshBasicMaterial({ color: 0xc6ff3e }), MAX_PICKUPS);
    this.coffeeMesh = this.makeInstanced(
      buildCoffeeGeometry(),
      new THREE.MeshBasicMaterial({ vertexColors: true }),
      MAX_PICKUPS,
    );

    this.particleMesh = this.makeInstanced(
      new THREE.OctahedronGeometry(0.3, 0),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      MAX_PARTICLES,
    );
    const shadowGeo = new THREE.PlaneGeometry(2.6, 2.6);
    shadowGeo.rotateX(-Math.PI / 2);
    this.shadowMesh = this.makeInstanced(
      shadowGeo,
      new THREE.MeshBasicMaterial({ map: makeBlobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.85 }),
      MAX_ENEMIES + 8,
    );

    const portalRingGeo = new THREE.RingGeometry(1.15, 1.65, 24);
    portalRingGeo.rotateX(-Math.PI / 2);
    this.portalRingMesh = this.makeInstanced(
      portalRingGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      24,
    );
    const portalCoreGeo = new THREE.CircleGeometry(1.2, 24);
    portalCoreGeo.rotateX(-Math.PI / 2);
    this.portalCoreMesh = this.makeInstanced(
      portalCoreGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }),
      24,
    );
    const laneGeo = new THREE.PlaneGeometry(1, 1);
    laneGeo.translate(0, 0.5, 0);
    laneGeo.rotateX(Math.PI / 2);
    this.laneMesh = this.makeInstanced(
      laneGeo,
      new THREE.MeshBasicMaterial({ color: 0xff4b63, transparent: true, opacity: 0.34, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      16,
    );

    // Shockwave pool
    const ringGeo = new THREE.RingGeometry(0.86, 1, 48);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xc6ff3e, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.shockRings.push({ mesh, active: false, t: 0, duration: 0.5, maxR: 10 });
    }

    // Ducks & drones meshes (prebuilt, toggled by level)
    const duckGeo = buildDuckGeometry();
    this.duckMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05, emissive: 0x3a2600, emissiveIntensity: 0.4 });
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(duckGeo, this.duckMat);
      m.visible = false;
      this.scene.add(m);
      this.duckMeshes.push(m);
    }
    const droneGeo = buildCompanionDroneGeometry();
    this.droneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.35, emissive: 0x0a3f3c, emissiveIntensity: 0.7 });
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(droneGeo, this.droneMat);
      m.visible = false;
      this.scene.add(m);
      this.droneMeshes.push(m);
    }

    // Preallocate pools
    for (let i = 0; i < MAX_ENEMIES; i++) this.enemyPool.push(this.blankEnemy());
    for (let i = 0; i < MAX_BULLETS; i++) this.bulletPool.push({ x: 0, z: 0, prevX: 0, prevZ: 0, vx: 0, vz: 0, life: 0, damage: 0, radius: 0.45, isRocket: false, fromDrone: false, spin: 0, uid: 0, pierce: 0, splash: 0, ignoreShield: false, style: 0, volleyId: 0, volleyIndex: 0, canBranch: false, branchedMask: 0, isBranch: false, alive: false });
    for (let i = 0; i < CANARY_ZONE_MAX; i++) this.burningZones.push({ active: false, x: 0, z: 0, radius: CANARY_ZONE_RADIUS, life: 0, maxLife: CANARY_ZONE_LIFETIME, tickCd: 0, spawnSeq: 0 });
    for (let i = 0; i < CANARY_VOLLEY_POOL; i++) this.plasmaVolleys.push({ id: 0, remaining: 0, placed: false, firstUid: 0, firstEndX: 0, firstEndZ: 0, firstEnded: false, alive: false });
    for (let i = 0; i < MAX_ENEMY_BULLETS; i++) this.eBulletPool.push({ x: 0, z: 0, prevX: 0, prevZ: 0, vx: 0, vz: 0, life: 0, damage: 0, fromBoss: false, alive: false });
    for (let i = 0; i < MAX_PICKUPS; i++) this.pickupPool.push({ kind: 0, x: 0, z: 0, prevX: 0, prevZ: 0, vx: 0, vz: 0, life: 0, value: 0, alive: false });
    for (let i = 0; i < MAX_PARTICLES; i++) this.particlePool.push({ x: 0, y: 0, z: 0, prevX: 0, prevY: 0, prevZ: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, size: 1, r: 1, g: 1, b: 1, alive: false });
    for (let i = 0; i < 24; i++) this.portals.push({ active: false, x: 0, z: 0, kind: 0, timer: 0, duration: 0.95 });
    for (let i = 0; i < 48; i++) this.labels.push({ active: false, x: 0, y: 0, z: 0, text: '', color: '#fff', life: 0, maxLife: 1, size: 18 });

    this.applyQuality();
    this.resize();
    const onResize = () => this.resize();
    window.addEventListener('resize', onResize);
    window.addEventListener('beforeunload', this.onBeforeUnload);
    this.unsubResize = () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('beforeunload', this.onBeforeUnload);
    };
    this.careerDamageMul = 1 + this.career.levelInfo().damageBonusPct / 100;

    this.input = new Input(canvas);
    const onVisibilityChange = () => {
      if (document.hidden) this.pauseWhenBackgrounded();
    };
    const onPageHide = () => this.pauseWhenBackgrounded();
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    this.unsubVisibility = () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
    this.setupTitleScene();

    this.loop = new GameLoop({
      update: (dt) => this.update(dt),
      render: (alpha) => this.render(alpha),
    });
    this.snapPrevState();
    this.loop.start();
  }

  private makeInstanced(geo: THREE.BufferGeometry, mat: THREE.Material, count: number): THREE.InstancedMesh {
    const m = new THREE.InstancedMesh(geo, mat, count);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.count = 0;
    m.setColorAt(0, new THREE.Color(1, 1, 1));
    this.scene.add(m);
    return m;
  }

  private blankEnemy(): Enemy {
    return {
      kind: 0, x: 0, z: 0, prevX: 0, prevZ: 0, vx: 0, vz: 0, lx: 0, lz: 1, hp: 1, maxHp: 1, radius: 1, speed: 4, damage: 10,
      scale: 1, isMini: false, angle: 0, prevAngle: 0, state: 0, timer: 0, shootCd: 1, freezeTimer: 0,
      hitFlash: 0, touchCd: 0, orbCd: 0, dashStamp: 0, score: 10, seed: 0, champion: false, lastBulletUid: 0, blockCd: 0, alive: false,
      debugAnchorX: null, debugAnchorZ: null,
    };
  }

  private rand = (): number => this.seedRng();

  private applyQuality(): void {
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(this.quality === 'high' ? Math.min(dpr, 2) : 1);
    this.resize();
  }

  setQuality(q: 'high' | 'low'): void {
    this.quality = q;
    writeStore('quality', q);
    this.applyQuality();
    this.emit();
  }

  private resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.overlay) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.overlay.width = Math.floor(w * dpr);
      this.overlay.height = Math.floor(h * dpr);
      this.overlay.style.width = w + 'px';
      this.overlay.style.height = h + 'px';
      this.ctx2d?.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  subscribe(fn: (s: HudSnapshot) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  get state(): ScreenState {
    return this._state;
  }

  private emit(): void {
    if (this.disposed) return;
    const snap = this.snapshot();
    for (const fn of this.listeners) fn(snap);
  }

  snapshot(): HudSnapshot {
    const dashMax = this.dashMaxCooldown();
    const localWave = localWaveForWave(this.wave);
    const loop = loopForWave(this.wave);
    const waveTitle = WAVE_TITLES[Math.min(WAVE_TITLES.length - 1, localWave - 1)] ?? `Ночь после релиза №${this.wave}`;
    const grade = getGrade(this.activeGrade());
    const role = getRole(this.activeRole());
    return {
      state: this._state,
      difficulty: this.difficulty,
      gradeId: grade.id,
      gradeSev: grade.sev,
      gradeName: grade.name,
      gradeRule: grade.rule,
      grades: this.hudGrades(),
      victoryGoal: this._state === 'victory' ? this.victoryGoal : null,
      roleId: role.id,
      roleName: role.name,
      rolePerk: role.perk,
      roleTradeoff: role.tradeoff,
      roles: this.hudRoles(),
      victoryRoleUnlocks: this._state === 'victory' ? this.victoryRoleUnlocks : [],
      score: Math.floor(this.score),
      bestScore: Math.max(this.bestScore, Math.floor(this.score)),
      bestWave: this.bestWave,
      combo: this.combo,
      comboMult: this.comboMult(),
      comboPct: Math.max(0, this.comboTimer / 3.6),
      hp: Math.max(0, Math.ceil(this.hp)),
      maxHp: Math.round(this.maxHp),
      hotfix: Math.min(100, this.hotfix),
      dashPct: this.dashCharges > 0 || this.dashCooldown <= 0 ? 0 : Math.min(1, this.dashCooldown / dashMax),
      wave: this.wave,
      waveTitle,
      loop,
      localWave,
      loopLabel: loopHudLabel(loop),
      victoryWave: VICTORY_WAVE,
      waveProgress: this.waveQuota > 0 ? Math.min(1, this.killsInWave / this.waveQuota) : 0,
      killsInWave: this.killsInWave,
      waveQuota: this.waveQuota,
      bossActive: this.bossActive,
      bossHpPct: this.bossActive ? Math.max(0, this.bossHp / this.bossMaxHp) : 0,
      bossName: this.bossName,
      bossIntro: this.bossIntroActive(),
      bossPhase: this.bossActive ? this.bossPhase : 0,
      bossInvulnerable: this.bossIsInvulnerable(),
      bossInvulnLabel: this.bossInvulnLabel(),
      bossPhaseFlash: this.bossHpFlash > 0,
      bossLine: this.bossLineTimer > 0 ? this.bossLine : null,
      bossFinisher: this.bossFinisherTimer > 0,
      endless: this.endless,
      banner: this.bannerTimer > 0 ? this.bannerData : null,
      hint: this.hintText,
      upgrades: this.currentChoices
        .filter((choice): choice is { kind: 'upgrade'; upgrade: UpgradeSpec } => choice.kind === 'upgrade')
        .map((choice) => choice.upgrade),
      upgradeLevels: { ...this.upgrades },
      stats: { kills: this.killsTotal, maxCombo: this.maxCombo, timeSec: this.runTime, shotsFired: this.shotsFired },
      crashReason: this.crashReason,
      crashKiller: this.crashKiller,
      isNewBest: this.isNewBest,
      muted: this.audio.muted,
      quality: this.quality,
      fps: Math.round(this.fps),
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      weaponId: this.career.data.equippedWeapon,
      weaponName: getWeaponSpec(this.career.data.equippedWeapon).name,
      weaponColor: getWeaponSpec(this.career.data.equippedWeapon).color,
      weaponTip: getWeaponSpec(this.career.data.equippedWeapon).tag,
      unlockedWeapons: [...this.career.data.unlockedWeapons],
      career: this.career.view(),
      runXpEarned: this.runXpEarned,
      runUnlocks: this.runUnlocks.slice(-6),
      nextWaveThreats: this.forecastWaveThreats(this.wave + 1),
      bonusUpgrade: this.bonusUpgradePick,
      incident: this.hudIncident(),
      weaponEvolution: this.hudWeaponEvolution(),
      upgradeHints: this.hudUpgradeHints(),
      unlockedEvolutions: this.hudUnlockedEvolutionWeapons(),
      tokenWallet: this.tokenWallet,
      takenDeals: DEALS.filter((deal) => this.takenDeals.has(deal.id)).map((deal) => deal.id),
      choiceCards: this.currentChoices.map((choice) => (
        choice.kind === 'deal'
          ? { kind: 'deal' as const, deal: choice.deal }
          : { kind: 'upgrade' as const, upgrade: choice.upgrade }
      )),
      rerollCost: rerollCostForCount(this.upgradeRerolls),
      rerollAvailable: this._state === 'upgrade' && (this.freeReroll || this.tokenWallet >= rerollCostForCount(this.upgradeRerolls)),
      rerollCount: this.upgradeRerolls,
      debts: this.hudDealDebts(),
      dashCharges: this.dashCharges,
      dashMaxCharges: this.dashMaxCharges(),
      creditUpgrade: this.creditUpgradePicksRemaining > 0,
      stageId: this.stageId,
      stageName: getStage(this.stageId).name,
      stageOrdinal: stageOrdinal(this.stageId),
      stageStartWave: getStage(this.stageId).startWave,
      stageEndWave: getStage(this.stageId).endWave,
      stageRule: getStage(this.stageId).rule,
      stageHudLabel: stageHudLabel(this.stageId),
      stageWaveRange: stageWaveRangeLabel(this.stageId),
      environmentObjects: this.hudEnvironmentObjects(),
      gatePhase: this.gatePhase,
      gates: this.gates.map((gate) => ({ id: gate.id, name: getGate(gate.id).name, x: gate.x, z: gate.z })),
      selectedGate: this.selectedGate,
      activeGateEffect: this.activeGateEffect,
      freeReroll: this.freeReroll,
      gateEffectLabel: gateHudEffectLabel(this.activeGateEffect, this.freeReroll),
      pauseGateEffect: gatePauseEffectLabel(this.activeGateEffect, this.freeReroll),
      nextWaveOpensGates: this._state === 'upgrade'
        && !this.gateBonusUpgradePick
        && shouldOpenGatesAfterWave(this.wave, this.endless),
    };
  }

  private hudDealDebts(): HudDealDebt[] {
    if (!this.takenDeals.has('prodCredit') || this.prodCreditPaybackAt <= 0) return [];
    return [{
      id: 'prodCredit',
      paybackWave: this.prodCreditPaybackAt,
      applied: this.prodCreditPaybackApplied,
      active: !this.prodCreditPaybackApplied,
    }];
  }

  private hudWeaponEvolution(): HudWeaponEvolution | null {
    const evolution = getEvolutionForWeapon(this.career.data.equippedWeapon);
    if (!evolution) return null;
    const spec = UPGRADES.find((upgrade) => upgrade.key === evolution.upgradeKey);
    const progress = getEvolutionProgress(evolution.upgradeKey, this.upgrades[evolution.upgradeKey] ?? 0);
    return {
      upgradeKey: evolution.upgradeKey,
      upgradeName: spec?.name ?? evolution.upgradeKey,
      level: progress.level,
      maxLevel: progress.maxLevel,
      unlocked: this.unlockedEvolutions.has(evolution.id),
      evolutionId: evolution.id,
      evolutionName: evolution.name,
      shortDescription: evolution.shortDescription,
    };
  }

  private hudUpgradeHints(): HudUpgradeHint[] {
    const weaponEvolution = this.hudWeaponEvolution();
    return this.currentChoices.map((choice) => {
      if (choice.kind !== 'upgrade') {
        return {
          key: 'maxhp',
          towardsEvolution: false,
          unlocksEvolution: false,
          evolutionName: null,
          level: 0,
          maxLevel: 0,
        };
      }
      const spec = choice.upgrade;
      const level = this.upgrades[spec.key] ?? 0;
      const towardsEvolution = !!weaponEvolution
        && !weaponEvolution.unlocked
        && spec.key === weaponEvolution.upgradeKey;
      return {
        key: spec.key,
        towardsEvolution,
        unlocksEvolution: towardsEvolution && level + 1 >= (weaponEvolution?.maxLevel ?? spec.maxLevel),
        evolutionName: towardsEvolution ? weaponEvolution!.evolutionName : null,
        level: towardsEvolution ? weaponEvolution!.level : level,
        maxLevel: towardsEvolution ? weaponEvolution!.maxLevel : spec.maxLevel,
      };
    });
  }

  private hudUnlockedEvolutionWeapons(): WeaponId[] {
    return EVOLUTIONS
      .filter((evolution) => this.unlockedEvolutions.has(evolution.id))
      .map((evolution) => evolution.weaponId);
  }

  private hudIncident(): HudIncident | null {
    if (this.incidentPhase !== 'active' || !this.incidentType) return null;
    if (this._state !== 'playing' && this._state !== 'paused') return null;
    if (!shouldScheduleIncident(this.wave)) return null;
    const duration = incidentTimerFor(this.incidentType);
    const timeRatio = duration > 0 ? Math.max(0, Math.min(1, this.incidentTimer / duration)) : 0;
    return {
      type: this.incidentType,
      title: INCIDENT_LABELS[this.incidentType],
      progressText: this.incidentProgressText(),
      rewardText: INCIDENT_REWARDS[this.incidentType],
      timeRatio,
      phase: this.incidentPhase,
    };
  }

  private incidentProgressText(): string {
    if (this.incidentType === 'service') {
      return `${this.incidentHoldProgress.toFixed(1)} / ${SERVICE_HOLD_DURATION.toFixed(1)} с`;
    }
    if (this.incidentType === 'pipeline') {
      return `${Math.max(0, Math.ceil(this.pipelineHp))} / ${Math.round(this.pipelineMaxHp)} HP`;
    }
    let collected = 0;
    for (const art of this.incidentArtifacts) if (art.collected) collected++;
    return `${collected} / ${DEPLOY_ARTIFACT_COUNT}`;
  }

  private forecastStageThreats(w: number): { text: string; fresh: boolean }[] {
    if (!isFirstWaveOfStage(w) || w <= 1) return [];
    return [{ text: getStage(stageIdForWave(w)).rule, fresh: true }];
  }

  private forecastWaveThreats(w: number): { text: string; fresh: boolean }[] {
    const dealThreats = this.forecastDealThreats(w);
    const stageThreats = this.forecastStageThreats(w);
    if (w % 5 === 0) {
      const boss = bossNameForWave(w);
      return dealThreats.concat(stageThreats).concat([
        { text: localWaveForWave(w) >= 20 ? `БОСС: ${boss} + миньоны` : localWaveForWave(w) >= 10 ? `БОСС: ${boss} + миньоны` : `БОСС: ${boss}`, fresh: true },
      ]);
    }
    const list: { text: string; fresh: boolean }[] = [];
    list.push({ text: 'NullPointer', fresh: false });
    if (w >= 2) list.push({ text: 'Дедлайны', fresh: w === 2 });
    if (w >= 3) list.push({ text: 'Слияния', fresh: w === 3 });
    if (w >= 3) list.push({ text: 'Перегрев стоек', fresh: w === 3 });
    if (w >= 4) list.push({ text: 'Щитоносцы', fresh: w === 4 });
    if (w >= 4) list.push({ text: 'Золотые элиты', fresh: w === 4 });
    if (w >= 6) list.push({ text: 'Руткиты', fresh: w === 6 });
    if (w >= 7) list.push({ text: 'Форк-бомбы', fresh: w === 7 });
    if (w >= 8) list.push({ text: 'Плотный залп дронов', fresh: false });
    return dealThreats.concat(stageThreats).concat(list.filter((x) => x.fresh).concat(list.filter((x) => !x.fresh))).slice(0, 7);
  }

  private forecastDealThreats(w: number): { text: string; fresh: boolean }[] {
    const threats: { text: string; fresh: boolean }[] = [];
    if (
      this.takenDeals.has('prodCredit')
      && this.prodCreditPaybackAt === w
      && !this.prodCreditPaybackApplied
    ) {
      threats.push({ text: 'Проценты по долгу', fresh: true });
    }
    if (this.takenDeals.has('legacyCrutch') && isLegacyCrutchEliteWave(w)) {
      threats.push({ text: 'Легаси-костыль: +1 элита', fresh: true });
    }
    return threats;
  }

  // ───────────────────────── Public controls ─────────────────────────

  setDifficulty(id: DifficultyId): void {
    if (this._state !== 'title') return;
    this.difficulty = id;
    writeStore('difficulty', id);
    this.audio.sfx('ui');
    this.emit();
  }

  setGrade(id: GradeId): void {
    if (this._state !== 'title') return;
    if (!this.career.selectGrade(id)) return;
    this.runGrade = id;
    this.audio.sfx('ui');
    this.emit();
  }

  setRole(id: RoleId): void {
    if (this._state !== 'title') return;
    if (!this.career.selectRole(id)) return;
    this.runRole = id;
    this.audio.sfx('ui');
    this.emit();
  }

  toggleMute(): void {
    this.audio.toggleMute();
    this.emit();
  }

  setInputBlocked(open: boolean): void {
    this.input.blocked = open;
    if (open) {
      this.input.reset();
      this.input.clearActions();
    }
  }

  equipWeapon(id: WeaponId): boolean {
    if (!this.career.equip(id)) return false;
    this.careerDamageMul = 1 + this.career.levelInfo().damageBonusPct / 100;
    this.syncGunAccent();
    this.audio.sfx('ui');
    if (this._state === 'playing') {
      this.addLabel(this.px, 3.8, this.pz, getWeaponSpec(id).name.toUpperCase(), getWeaponSpec(id).color, 17);
    }
    this.emit();
    return true;
  }

  cycleWeapon(dir: 1 | -1 = 1): void {
    const next = this.career.equipNextUnlocked(dir);
    this.syncGunAccent();
    this.audio.sfx('ui');
    if (this._state === 'playing') {
      this.addLabel(this.px, 3.8, this.pz, getWeaponSpec(next).name.toUpperCase(), getWeaponSpec(next).color, 16);
    }
    this.emit();
  }

  equipBySlot(slotIndex: number): void {
    const spec = WEAPONS[slotIndex];
    if (!spec) return;
    if (this.career.isUnlocked(spec.id)) this.equipWeapon(spec.id);
    else if (this._state === 'playing') {
      this.addLabel(this.px, 3.8, this.pz, `ЗАКРЫТО: ${spec.meritLabel}`, '#ffa928', 13);
      this.audio.sfx('ui');
    }
  }

  resetCareerProgress(): void {
    this.career.resetCareer();
    this.runGrade = this.career.data.selectedGrade;
    this.runRole = this.career.data.selectedRole;
    this.victoryGoal = null;
    this.victoryRoleUnlocks = [];
    this.careerDamageMul = 1;
    this.syncGunAccent();
    this.audio.sfx('ui');
    this.emit();
  }

  private syncGunAccent(): void {
    const mat = this.playerRig.gunGlow.material as THREE.MeshStandardMaterial;
    const col = new THREE.Color(getWeaponSpec(this.career.data.equippedWeapon).color);
    mat.color.copy(col);
    mat.emissive.copy(col);
  }

  setJoystick(x: number, z: number, active: boolean): void {
    this.input.setJoystick(x, z, active);
  }

  triggerDash(): void {
    if (this._state === 'playing') {
      this.tryDash();
      this.emitSoon();
    }
  }

  triggerHotfix(): void {
    if (this._state === 'playing') {
      this.tryHotfix();
      this.emit();
    }
  }

  startRun(): void {
    this.audio.ensureCtxPublic();
    this.clearWorld();
    this.resetStageToDev();
    this.seedRng = mulberry32(((Date.now() & 0xfffffff) ^ (this.difficulty.charCodeAt(0) * 7919)) >>> 0);
    const diff = DIFFICULTIES[this.difficulty];
    this.runRole = this.career.data.selectedRole;
    this.maxHp = applyRoleMaxHp(diff.playerHp, this.roleMods());
    this.hp = this.maxHp;
    const cLvl = this.career.levelInfo();
    this.careerDamageMul = 1 + cLvl.damageBonusPct / 100;
    this.hotfix = Math.min(100, 35 + cLvl.startHotfixBonus);
    this.px = 0;
    this.pz = 2;
    this.prevPx = 0;
    this.prevPz = 2;
    this.pvx = this.pvz = 0;
    this.playerRig.root.visible = true;
    this.playerRig.root.position.set(this.px, 0, this.pz);
    this.aimAngle = 0;
    this.prevAimAngle = 0;
    this.score = 0;
    this.isNewBest = false;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.killsTotal = 0;
    this.shotsFired = 0;
    this.lastPlayerShotDamage = 0;
    this.runTime = 0;
    this.upgrades = {};
    this.resetEvolutions();
    this.resetDeals();
    this.invuln = 1.0;
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.dashCharges = this.dashMaxCharges();
    this.fireCd = 0;
    this.hitStop = 0;
    this.shake = 0;
    this.camPunch = 0;
    this.hurtFlash = 0;
    this.secondWindReady = false;
    this.crashReason = '';
    this.crashKiller = '';
    this.runXpEarned = 0;
    this.runUnlocks = [];
    this.careerSaveTimer = 4;
    this.ventSpawnTimer = 7.5;
    this.pendingBanners = [];
    for (const b of this.pendingBombBlasts) b.x = 0;
    this.pendingBombBlasts.length = 0;
    this.career.bump('totalRuns');
    this.career.save();
    this.syncGunAccent();
    this.endless = false;
    this.winCountedRun = false;
    this.runGrade = this.career.data.selectedGrade;
    this.runRole = this.career.data.selectedRole;
    this.victoryGoal = null;
    this.victoryRoleUnlocks = [];
    this.wave = 1;
    this.prepareWave();
    this.stateTransition('playing');
    this.audio.setStageTheme(this.stageId);
    this.audio.startMusic();
    this.audio.setIntensity(0.15, false);
    this.audio.sfx('wave');
    this.input.reset();
    this.input.clearActions();
    this.clearFocus();
    this.snapPrevState();
    this.showBanner(`ВОЛНА 1 · 17:55 ПЯТНИЦА`, 'Автоогонь включён — просто двигайся и уворачивайся!', 'lime', 3.4);
    this.hintText = this.isTouchDevice() ? 'Левая половина экрана — джойстик. Кнопки справа — рывок и хотфикс.' : 'WASD / стрелки — движение · ЛКМ — прицельный залп · SPACE — рывок';
    this.emit();
  }

  restartRun(): void {
    this.startRun();
  }

  togglePause(): void {
    if (this._state === 'playing') {
      this.stateTransition('paused');
      this.audio.stopMusic();
      this.audio.sfx('ui');
      this.input.reset();
      this.emit();
    } else if (this._state === 'paused') {
      this.resumeRun();
    }
  }

  /** Pause an active run when the tab/app is hidden. Other screens stay unchanged. */
  private pauseWhenBackgrounded(): void {
    if (this.disposed || this._state !== 'playing') return;
    this.stateTransition('paused');
    this.audio.stopMusic();
    this.input.reset();
    this.input.clearActions();
    this.emit();
  }

  resumeRun(): void {
    if (this._state !== 'paused') return;
    this.stateTransition('playing');
    this.input.clearActions();
    this.audio.setStageTheme(this.stageId);
    this.audio.startMusic();
    this.audio.sfx('ui');
    this.clearFocus();
    this.emit();
  }

  backToTitle(): void {
    this.clearWorld();
    this.wave = 1;
    this.endless = false;
    this.setupTitleScene();
    this.snapPrevState();
    this.audio.stopMusic();
    this.stateTransition('title');
    this.hintText = null;
    this.emit();
  }

  pickUpgrade(index: number): void {
    if (this._state !== 'upgrade') return;
    const choice = this.currentChoices[index];
    if (!choice) return;
    const pickedDeal = choice.kind === 'deal' ? choice.deal.id : null;
    if (choice.kind === 'deal') this.takeDeal(choice.deal.id);
    else this.applyUpgrade(choice.upgrade.key);
    this.currentChoices = [];
    this.hp = Math.max(UNTESTED_MIN_HP, Math.min(this.maxHp, this.hp + this.gradeHeal(DEAL_PICK_HEAL)));
    this.invuln = 1.2;
    this.audio.sfx(pickedDeal ? 'deal' : 'ui');

    if (pickedDeal === 'prodCredit') {
      this.creditUpgradePicksRemaining = PROD_CREDIT_EXTRA_PICKS;
      this.openUpgradeSelection();
      this.clearFocus();
      return;
    }

    if (this.creditUpgradePicksRemaining > 0) {
      this.creditUpgradePicksRemaining--;
      if (this.creditUpgradePicksRemaining > 0) {
        this.openUpgradeSelection();
        this.clearFocus();
        return;
      }
    }

    if (this.bonusUpgradeQueued) {
      this.bonusUpgradeQueued = false;
      this.bonusUpgradePick = true;
      this.openUpgradeSelection();
      this.clearFocus();
      return;
    }

    this.bonusUpgradePick = false;
    if (this.gateBonusUpgradePick) {
      this.gateBonusUpgradePick = false;
      this.beginWaveAfterGate();
      return;
    }
    if (shouldOpenGatesAfterWave(this.wave, this.endless)) {
      this.openGateSelection();
      return;
    }
    this.beginNextWave();
  }

  rerollUpgrades(): void {
    if (this._state !== 'upgrade') return;
    if (this.freeReroll) {
      this.freeReroll = false;
      this.currentChoices = this.buildUpgradeChoices(this.upgradeScreenOffersDeal);
      this.audio.sfx('reroll');
      this.emit();
      return;
    }
    const cost = rerollCostForCount(this.upgradeRerolls);
    if (this.tokenWallet < cost) return;
    this.tokenWallet -= cost;
    this.tokensSpent += cost;
    this.upgradeRerolls++;
    this.currentChoices = this.buildUpgradeChoices(this.upgradeScreenOffersDeal);
    this.audio.sfx('reroll');
    this.emit();
  }

  continueEndless(): void {
    if (this._state !== 'victory') return;
    this.endless = true;
    this.openUpgradeSelection();
  }

  // Debug/verification hooks — never rendered in normal UI
  debugSetStage(id: string): void {
    if (!isStageId(id)) return;
    this.beginStageChange(id, true);
    this.syncEnvironmentToStage();
    this.emit();
  }

  debugStageSnapshot(): {
    id: StageId;
    name: string;
    ordinal: number;
    startWave: number;
    endWave: number | null;
    appliedThemeId: StageId;
    transitionActive: boolean;
    transitionProgress: number;
    wave: number;
    loop: number;
    localWave: number;
  } {
    const stage = getStage(this.stageId);
    const progress = this.stageTransitionActive
      ? Math.min(1, this.stageTransitionElapsed / STAGE_TRANSITION_DURATION)
      : 1;
    return {
      id: this.stageId,
      name: stage.name,
      ordinal: stageOrdinal(this.stageId),
      startWave: stage.startWave,
      endWave: stage.endWave,
      appliedThemeId: this.stageAppliedTheme.id,
      transitionActive: this.stageTransitionActive,
      transitionProgress: progress,
      wave: this.wave,
      loop: loopForWave(this.wave),
      localWave: localWaveForWave(this.wave),
    };
  }

  debugLoopSnapshot(): {
    loop: number;
    localWave: number;
    wave: number;
    endless: boolean;
    loopLabel: string;
  } {
    const loop = loopForWave(this.wave);
    return {
      loop,
      localWave: localWaveForWave(this.wave),
      wave: this.wave,
      endless: this.endless,
      loopLabel: loopHudLabel(loop),
    };
  }

  debugJumpToLoopWave(loop: number, localWave: number): void {
    this.debugJumpToWave(waveForLoopLocal(loop, localWave));
  }

  debugJumpToWave(n: number): void {
    if (this._state !== 'playing') this.startRun();
    this.bannerTimer = 0;
    this.pendingBanners = [];
    this.clearActiveThreats();
    this.wave = Math.max(1, Math.floor(n));
    this.endless = this.wave > VICTORY_WAVE;
    this.resetIncidentRunState();
    this.clearGateRuntime(true);
    this.prepareWave();
    this.waveSpawnDelay = 0.05;
    this.bossSpawned = false;
    this.stateTransition('playing');
    this.emit();
  }

  debugStartScanner(): void {
    if (this._state !== 'playing') this.startRun();
    if (this.stageId !== 'staging') this.debugSetStage('staging');
    this.scannerBeam = pickScannerBeam(this.rand);
    this.scannerPhase = 'warn';
    this.scannerTimer = SCANNER_WARN_DURATION;
    this.scannerHitThisPass = false;
    this.announceNewThreat(
      'scanner',
      'НОВАЯ УГРОЗА: СКАНЕР АВТОТЕСТОВ',
      'Сначала полоса на полу, затем луч. Рывок проходит сквозь луч без урона',
      'cyan',
    );
    this.syncEnvironmentVisuals();
    this.emit();
  }

  debugStartSector(index?: number): void {
    if (this._state !== 'playing') this.startRun();
    if (this.stageId !== 'preprod') this.debugSetStage('preprod');
    const next = index == null ? pickDisabledSector(this.rand, this.lastSectorIndex) : ((Math.floor(index) % 4) + 4) % 4;
    this.sectorIndex = next;
    this.lastSectorIndex = next;
    this.sectorPhase = 'warn';
    this.sectorTimer = SECTOR_WARN_DURATION;
    this.announceNewThreat(
      'sector',
      'НОВАЯ УГРОЗА: ОТКЛЮЧАЕМЫЙ СЕКТОР',
      'Мигающий сектор пола скоро погаснет и начнёт бить током. Уйди или сделай рывок',
      'coral',
    );
    this.syncEnvironmentVisuals();
    this.emit();
  }

  debugStartConveyor(): void {
    if (this._state !== 'playing') this.startRun();
    if (this.stageId !== 'preprod') this.debugSetStage('preprod');
    this.conveyorTimers = [CONVEYOR_WARN_DURATION, CONVEYOR_WARN_DURATION];
    for (const lane of this.conveyorLanes) lane.warning = true;
    this.announceNewThreat(
      'conveyor',
      'НОВАЯ УГРОЗА: КОНВЕЙЕР',
      'Полосы через центр толкают вдоль оси и меняют направление после предупреждения',
      'cyan',
    );
    this.syncEnvironmentVisuals();
    this.emit();
  }

  debugCoverPositions(): { x: number; z: number; yaw: number; halfW: number; halfD: number }[] {
    return this.covers.map((cover) => ({
      x: cover.x,
      z: cover.z,
      yaw: cover.yaw,
      halfW: cover.halfW,
      halfD: cover.halfD,
    }));
  }

  debugGatePositions(): { id: GateId; x: number; z: number }[] {
    return this.gates.map((gate) => ({ id: gate.id, x: gate.x, z: gate.z }));
  }

  debugOpenGatePhase(): void {
    if (this._state !== 'playing' && this._state !== 'upgrade' && this._state !== 'paused') this.startRun();
    this.openGateSelection();
  }

  debugEnterGate(id: string): void {
    if (!isGateId(id)) return;
    if (!this.gatePhase) this.debugOpenGatePhase();
    this.enterGate(id);
  }

  debugGateSnapshot(): {
    gatePhase: boolean;
    gates: { id: GateId; name: string; x: number; z: number }[];
    selectedGate: GateId | null;
    activeGateEffect: GateId | null;
    freeReroll: boolean;
    gateTimer: number;
    scannerPhase: 'idle' | 'warn' | 'active';
    sectorPhase: 'idle' | 'warn' | 'active';
    sectorIndex: number;
    conveyorLanes: ConveyorLane[];
    covers: { x: number; z: number }[];
    hp: number;
    dashTimer: number;
    invuln: number;
    px: number;
    pz: number;
    eBulletCount: number;
    state: ScreenState;
    wave: number;
    stageId: StageId;
  } {
    return {
      gatePhase: this.gatePhase,
      gates: this.gates.map((gate) => ({ id: gate.id, name: getGate(gate.id).name, x: gate.x, z: gate.z })),
      selectedGate: this.selectedGate,
      activeGateEffect: this.activeGateEffect,
      freeReroll: this.freeReroll,
      gateTimer: this.gateTimer,
      scannerPhase: this.scannerPhase,
      sectorPhase: this.sectorPhase,
      sectorIndex: this.sectorIndex,
      conveyorLanes: this.conveyorLanes.map((lane) => ({ ...lane })),
      covers: this.covers.map((cover) => ({ x: cover.x, z: cover.z })),
      hp: this.hp,
      dashTimer: this.dashTimer,
      invuln: this.invuln,
      px: this.px,
      pz: this.pz,
      eBulletCount: this.eBullets.length,
      state: this._state,
      wave: this.wave,
      stageId: this.stageId,
    };
  }

  debugPointBlocksEnemyBullet(x: number, z: number): boolean {
    return pointHitsAnyCover(x, z, this.covers, 0, ENEMY_BULLET_COVER_RADIUS);
  }

  debugBusyScene(): void {
    if (this._state !== 'playing') this.startRun();
    this.bannerTimer = 0;
    this.upgrades = { multishot: 3, firerate: 2, damage: 2, ducks: 3, drones: 2, freeze: 2, rockets: 2, magnet: 1, dash: 1 };
    this.hotfix = 100;
    this.wave = 6;
    this.waveQuota = 900;
    this.killsInWave = 0;
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2;
      const r = 9 + (i % 5) * 2.4;
      const kind = i % 5 === 0 ? K_MERGE : i % 3 === 0 ? K_DRONE : i % 4 === 0 ? K_RUNNER : K_NULL;
      const e = this.spawnEnemy(kind, Math.sin(a) * r + this.px, Math.cos(a) * r + this.pz, false);
      if (e) e.hp = e.maxHp = 80;
    }
    this.emit();
  }

  debugForceGameOver(): void {
    if (this._state !== 'playing') this.startRun();
    this.secondWindReady = false;
    this.invuln = 0;
    this.hp = 1;
    this.damagePlayer(999, 'nullbug');
  }

  debugForceVictory(): void {
    this.wave = VICTORY_WAVE;
    this.endless = false;
    if (this._state !== 'playing') this.startRun();
    this.triggerVictory();
  }

  debugUnlockGrade(id: string): void {
    if (!isGradeId(id)) return;
    this.career.unlockGrade(id);
    this.emit();
  }

  debugSelectGrade(id: string): void {
    if (!isGradeId(id)) return;
    if (this._state !== 'title') this.backToTitle();
    this.setGrade(id);
  }

  debugGradeSnapshot(): {
    selected: GradeId;
    run: GradeId;
    maxUnlocked: GradeId;
    medals: GradeId[];
    grades: HudGradeOption[];
    victoryGoal: VictoryGoalView | null;
  } {
    return {
      selected: this.career.data.selectedGrade,
      run: this.runGrade,
      maxUnlocked: this.career.data.maxUnlockedGrade,
      medals: [...this.career.data.gradeMedals],
      grades: this.hudGrades(),
      victoryGoal: this.victoryGoal,
    };
  }

  debugRecordGradeVictory(id?: string): void {
    if (id && isGradeId(id)) {
      this.career.unlockGrade(id);
      this.career.selectGrade(id);
      this.runGrade = id;
    }
    this.debugForceVictory();
  }

  debugUnlockRole(id: string): void {
    if (!isRoleId(id)) return;
    this.career.unlockRole(id);
    this.emit();
  }

  debugSelectRole(id: string): void {
    if (!isRoleId(id)) return;
    if (this._state !== 'title') this.backToTitle();
    this.setRole(id);
  }

  debugRoleSnapshot(): {
    selected: RoleId;
    run: RoleId;
    unlocked: RoleId[];
    roles: HudRoleOption[];
    modifiers: RoleModifiers;
    victoryRoleUnlocks: HudRoleUnlock[];
    maxHp: number;
    dashCooldown: number;
    moveSpeed: number;
    fireRateMul: number;
  } {
    const role = getRole(this.activeRole());
    return {
      selected: this.career.data.selectedRole,
      run: this.runRole,
      unlocked: [...this.career.data.unlockedRoles],
      roles: this.hudRoles(),
      modifiers: { ...role.modifiers },
      victoryRoleUnlocks: [...this.victoryRoleUnlocks],
      maxHp: this.maxHp,
      dashCooldown: this.dashMaxCooldown(),
      moveSpeed: 11.6 * this.roleMods().moveSpeedMul,
      fireRateMul: this.roleMods().fireRateMul,
    };
  }

  debugIncidentSnapshot(): {
    phase: IncidentPhase;
    type: IncidentType | null;
    label: string | null;
    timer: number;
    delay: number;
    waveElapsed: number;
    spawnX: number;
    spawnZ: number;
    spawnRadius: number;
    wave: number;
    autoEnabled: boolean;
    bonusUpgradeQueued: boolean;
    bonusUpgradePick: boolean;
    pendingElitePenalty: boolean;
    elitePenaltyAppliedThisWave: boolean;
    championCount: number;
    killsInWave: number;
    waveQuota: number;
    state: ScreenState;
    holdProgress: number;
    zoneRadius: number;
    pipelineHp: number;
    pipelineMaxHp: number;
    pipelineX: number;
    pipelineZ: number;
    miniCount: number;
    artifacts: { x: number; z: number; collected: boolean }[];
    artifactsCollected: number;
    meshCount: number;
    pickupCount: number;
    score: number;
    hp: number;
    maxHp: number;
    hotfix: number;
    playerX: number;
    playerZ: number;
    hud: HudIncident | null;
    indicatorVisible: boolean;
    indicatorX: number;
    indicatorY: number;
    targetScreenX: number;
    targetScreenY: number;
    targetOnScreen: boolean;
    lastIncidentSfx: SfxName | null;
    incidentSfxLog: SfxName[];
    bannerTitle: string | null;
    bannerSubtitle: string | null;
  } {
    let miniCount = 0;
    for (const e of this.enemies) if (e.isMini) miniCount++;
    let artifactsCollected = 0;
    for (const art of this.incidentArtifacts) if (art.collected) artifactsCollected++;
    return {
      phase: this.incidentPhase,
      type: this.incidentType,
      label: this.incidentType ? INCIDENT_LABELS[this.incidentType] : null,
      timer: this.incidentTimer,
      delay: this.incidentDelay,
      waveElapsed: this.incidentWaveElapsed,
      spawnX: this.incidentSpawnX,
      spawnZ: this.incidentSpawnZ,
      spawnRadius: Math.hypot(this.incidentSpawnX, this.incidentSpawnZ),
      wave: this.wave,
      autoEnabled: this.incidentsAutoEnabled,
      bonusUpgradeQueued: this.bonusUpgradeQueued,
      bonusUpgradePick: this.bonusUpgradePick,
      pendingElitePenalty: this.pendingElitePenalty,
      elitePenaltyAppliedThisWave: this.elitePenaltyAppliedThisWave,
      championCount: this.countChampions(),
      killsInWave: this.killsInWave,
      waveQuota: this.waveQuota,
      state: this._state,
      holdProgress: this.incidentHoldProgress,
      zoneRadius: SERVICE_ZONE_RADIUS,
      pipelineHp: this.pipelineHp,
      pipelineMaxHp: this.pipelineMaxHp,
      pipelineX: this.incidentSpawnX,
      pipelineZ: this.incidentSpawnZ,
      miniCount,
      artifacts: this.incidentArtifacts.map((art) => ({ x: art.x, z: art.z, collected: art.collected })),
      artifactsCollected,
      meshCount: this.countIncidentMeshes(),
      pickupCount: this.pickups.length,
      score: this.score,
      hp: this.hp,
      maxHp: this.maxHp,
      hotfix: this.hotfix,
      playerX: this.px,
      playerZ: this.pz,
      hud: this.hudIncident(),
      indicatorVisible: this.incidentIndicator.visible,
      indicatorX: this.incidentIndicator.x,
      indicatorY: this.incidentIndicator.y,
      targetScreenX: this.incidentIndicator.targetX,
      targetScreenY: this.incidentIndicator.targetY,
      targetOnScreen: this.incidentIndicator.targetOnScreen,
      lastIncidentSfx: this.lastIncidentSfx,
      incidentSfxLog: this.incidentSfxLog.slice(),
      bannerTitle: this.bannerTimer > 0 ? this.bannerData?.title ?? null : null,
      bannerSubtitle: this.bannerTimer > 0 ? this.bannerData?.subtitle ?? null : null,
    };
  }

  debugSetIncidentsAutoEnabled(enabled: boolean): void {
    this.incidentsAutoEnabled = enabled;
  }

  debugScheduleIncident(type?: IncidentType): void {
    if (this._state !== 'playing') this.startRun();
    this.scheduleIncident(type ?? pickIncidentType(this.rand));
    this.emit();
  }

  debugTriggerIncident(type?: IncidentType): void {
    if (this._state !== 'playing') this.startRun();
    if (type || this.incidentPhase !== 'scheduled' || !this.incidentType) {
      this.scheduleIncident(type ?? this.incidentType ?? pickIncidentType(this.rand));
    }
    this.activateIncident();
    this.emit();
  }

  debugCompleteIncident(): void {
    this.completeIncident();
    this.emit();
  }

  debugFailIncident(): void {
    if (this.incidentPhase === 'scheduled') this.activateIncident();
    this.failIncident();
    this.emit();
  }

  debugClearWave(): void {
    if (this._state !== 'playing') this.startRun();
    this.killsInWave = this.waveQuota;
    this.onWaveCleared();
  }

  debugSetKillsInWave(kills: number): void {
    this.killsInWave = Math.max(0, Math.floor(kills));
    this.emit();
  }

  debugActivateVent(x: number, z: number, radius = 3): void {
    for (const v of this.vents) {
      if (!v.active) {
        v.active = true;
        v.x = x;
        v.z = z;
        v.radius = radius;
        v.state = 1;
        v.timer = 30;
        v.duration = 30;
        v.tickCd = 99;
        return;
      }
    }
  }

  debugPickIncidentSpawn(): { x: number; z: number; radius: number } {
    const point = pickIncidentSpawnPoint(this.rand, this.vents, SERVICE_ZONE_RADIUS, undefined, (x, z) => this.coverBlocked(x, z));
    return { x: point.x, z: point.z, radius: Math.hypot(point.x, point.z) };
  }

  debugChampionCount(): number {
    return this.countChampions();
  }

  debugSetPlayerPos(x: number, z: number): void {
    this.px = x;
    this.pz = z;
    this.prevPx = x;
    this.prevPz = z;
    this.pvx = 0;
    this.pvz = 0;
    this.playerRig.root.position.set(x, 0, z);
  }

  debugClearEnemies(): void {
    while (this.enemies.length) this.releaseEnemyAt(this.enemies.length - 1);
    while (this.bullets.length) this.releaseBulletAt(this.bullets.length - 1);
    while (this.eBullets.length) this.releaseEnemyBulletAt(this.eBullets.length - 1);
    for (const p of this.portals) p.active = false;
  }

  debugClearPickups(): void {
    while (this.pickups.length) this.releasePickupAt(this.pickups.length - 1);
  }

  debugSpawnPickup(kind: number, x: number, z: number, value = 15): { kind: number; x: number; z: number; value: number } | null {
    if (this._state !== 'playing') this.startRun();
    this.spawnPickup(kind, x, z, value);
    const spawned = this.pickups[this.pickups.length - 1];
    if (!spawned) return null;
    this.emit();
    return { kind: spawned.kind, x: spawned.x, z: spawned.z, value: spawned.value };
  }

  debugSetHotfix(value: number): void {
    this.hotfix = Math.max(0, Math.min(100, value));
  }

  debugSetHp(hp: number, maxHp?: number): void {
    if (maxHp !== undefined) this.maxHp = Math.max(1, maxHp);
    this.hp = Math.max(0, Math.min(this.maxHp, hp));
  }

  debugSetMagnet(level: number): void {
    this.upgrades.magnet = Math.max(0, Math.floor(level));
  }

  debugSetUpgradeLevel(key: UpgradeKey, level: number): void {
    if (!UPGRADES.some((upgrade) => upgrade.key === key)) return;
    if (this._state === 'title' || this._state === 'gameover' || this._state === 'victory') this.startRun();
    this.upgrades[key] = Math.max(0, Math.floor(level));
    this.tryUnlockEvolutionForUpgrade(key);
    this.emit();
  }

  debugApplyUpgrade(key: UpgradeKey): void {
    if (!UPGRADES.some((upgrade) => upgrade.key === key)) return;
    if (this._state === 'title' || this._state === 'gameover' || this._state === 'victory') this.startRun();
    this.applyUpgrade(key);
    this.emit();
  }

  debugUnlockEvolution(id: EvolutionId): void {
    if (!getEvolutionById(id)) return;
    if (this._state === 'title' || this._state === 'gameover' || this._state === 'victory') this.startRun();
    this.unlockedEvolutions.add(id);
    this.emit();
  }

  debugSetTokenWallet(count: number): void {
    this.tokenWallet = Math.max(0, Math.floor(count));
    this.emit();
  }

  debugTakeDeal(id: DealId): void {
    if (!getDealById(id)) return;
    if (this._state === 'title' || this._state === 'gameover' || this._state === 'victory') this.startRun();
    this.takeDeal(id);
    this.emit();
  }

  debugDealSnapshot(): {
    wallet: number;
    spent: number;
    takenDeals: DealId[];
    availableDeals: DealId[];
    debts: HudDealDebt[];
    dashCharges: number;
    dashMaxCharges: number;
    rerollCost: number;
    rerollCount: number;
    rerollAvailable: boolean;
    creditUpgradePicksRemaining: number;
    choiceCards: HudChoiceCard[];
    championCount: number;
    activeOverheats: number;
    hp: number;
    maxHp: number;
    score: number;
    hotfix: number;
    wave: number;
    waveQuota: number;
    bossHp: number;
    bossMaxHp: number;
    bossActive: boolean;
    state: ScreenState;
    pickupCount: number;
    pickups: { kind: number; x: number; z: number; value: number }[];
    ventSpawnTimer: number;
    waveSpawnDelay: number;
    vents: { x: number; z: number; timer: number; state: number }[];
    dashCooldown: number;
    dashTimer: number;
    bonusUpgradeQueued: boolean;
    bonusUpgradePick: boolean;
    creditUpgrade: boolean;
  } {
    return {
      wallet: this.tokenWallet,
      spent: this.tokensSpent,
      takenDeals: DEALS.filter((deal) => this.takenDeals.has(deal.id)).map((deal) => deal.id),
      availableDeals: listRemainingDeals(this.takenDeals).map((deal) => deal.id),
      debts: this.hudDealDebts(),
      dashCharges: this.dashCharges,
      dashMaxCharges: this.dashMaxCharges(),
      rerollCost: rerollCostForCount(this.upgradeRerolls),
      rerollCount: this.upgradeRerolls,
      rerollAvailable: this._state === 'upgrade' && (this.freeReroll || this.tokenWallet >= rerollCostForCount(this.upgradeRerolls)),
      creditUpgradePicksRemaining: this.creditUpgradePicksRemaining,
      choiceCards: this.currentChoices.map((choice) => (
        choice.kind === 'deal'
          ? { kind: 'deal' as const, deal: choice.deal }
          : { kind: 'upgrade' as const, upgrade: choice.upgrade }
      )),
      championCount: this.countChampions(),
      activeOverheats: this.countActiveVents(),
      hp: this.hp,
      maxHp: this.maxHp,
      score: Math.floor(this.score),
      hotfix: this.hotfix,
      wave: this.wave,
      waveQuota: this.waveQuota,
      bossHp: this.bossHp,
      bossMaxHp: this.bossMaxHp,
      bossActive: this.bossActive,
      state: this._state,
      pickupCount: this.pickups.length,
      pickups: this.pickups.map((pickup) => ({
        kind: pickup.kind,
        x: pickup.x,
        z: pickup.z,
        value: pickup.value,
      })),
      ventSpawnTimer: this.ventSpawnTimer,
      waveSpawnDelay: this.waveSpawnDelay,
      vents: this.vents.filter((vent) => vent.active).map((vent) => ({
        x: vent.x,
        z: vent.z,
        timer: vent.timer,
        state: vent.state,
      })),
      dashCooldown: this.dashCooldown,
      dashTimer: this.dashTimer,
      bonusUpgradeQueued: this.bonusUpgradeQueued,
      bonusUpgradePick: this.bonusUpgradePick,
      creditUpgrade: this.creditUpgradePicksRemaining > 0,
    };
  }

  debugOpenDealUpgrade(id: DealId): void {
    if (!getDealById(id)) return;
    if (this._state === 'title' || this._state === 'gameover' || this._state === 'victory') this.startRun();
    this.bonusUpgradePick = false;
    this.creditUpgradePicksRemaining = 0;
    this.upgradeRerolls = 0;
    this.upgradeScreenOffersDeal = true;
    this.currentChoices = this.buildUpgradeChoices(true, id);
    this.stateTransition('upgrade');
    this.audio.stopMusic();
    this.input.reset();
    this.emit();
  }

  debugRerollUpgrades(): void {
    this.rerollUpgrades();
  }

  debugActiveOverheatCount(): number {
    return this.countActiveVents();
  }

  debugDashCharges(): number {
    return this.dashCharges;
  }

  debugTryDash(): void {
    if (this._state !== 'playing') this.startRun();
    this.tryDash();
    this.emit();
  }

  isWeaponEvolutionActive(weaponId: WeaponId): boolean {
    const evolution = getEvolutionForWeapon(weaponId);
    if (!evolution) return false;
    return isEvolutionActive(evolution.id, this.unlockedEvolutions, this.career.data.equippedWeapon);
  }

  debugEvolutionSnapshot(): {
    unlocked: EvolutionId[];
    active: EvolutionId | null;
    equippedWeapon: WeaponId;
    evolutions: {
      id: EvolutionId;
      weaponId: WeaponId;
      upgradeKey: UpgradeKey;
      name: string;
      shortDescription: string;
      level: number;
      maxLevel: number;
      unlocked: boolean;
      active: boolean;
      unlockReady: boolean;
    }[];
  } {
    const equippedWeapon = this.career.data.equippedWeapon;
    const evolutions = EVOLUTIONS.map((evolution) => {
      const progress = getEvolutionProgress(evolution.upgradeKey, this.upgrades[evolution.upgradeKey] ?? 0);
      const unlocked = this.unlockedEvolutions.has(evolution.id);
      return {
        id: evolution.id,
        weaponId: evolution.weaponId,
        upgradeKey: evolution.upgradeKey,
        name: evolution.name,
        shortDescription: evolution.shortDescription,
        level: progress.level,
        maxLevel: progress.maxLevel,
        unlocked,
        active: isEvolutionActive(evolution.id, this.unlockedEvolutions, equippedWeapon),
        unlockReady: progress.unlocked,
      };
    });
    const activeEvolution = evolutions.find((evolution) => evolution.active) ?? null;
    return {
      unlocked: EVOLUTIONS.filter((evolution) => this.unlockedEvolutions.has(evolution.id)).map((evolution) => evolution.id),
      active: activeEvolution?.id ?? null,
      equippedWeapon,
      evolutions,
    };
  }

  debugLockFire(locked: boolean): void {
    this.debugFireLocked = locked;
    this.debugSingleVolley = false;
    this.fireCd = locked ? 999 : 0;
  }

  debugClearLastPlayerShotDamage(): void {
    this.lastPlayerShotDamage = 0;
  }

  debugArmSingleVolley(): void {
    this.debugFireLocked = false;
    this.debugSingleVolley = true;
    this.fireCd = 0;
  }

  debugUnlockAllWeapons(): void {
    const ids: WeaponId[] = ['macro', 'laser', 'plasma', 'void', 'rail'];
    for (const id of ids) {
      if (!this.career.data.unlockedWeapons.includes(id)) this.career.data.unlockedWeapons.push(id);
    }
    this.career.save();
    this.emit();
  }

  debugSpawnEnemyAt(kind: number, x: number, z: number): { x: number; z: number; hp: number; kind: number } | null {
    if (this._state !== 'playing') this.startRun();
    const e = this.spawnEnemy(kind, x, z, false);
    if (!e) return null;
    e.champion = false;
    e.scale = kind === K_MERGE ? 1.08 : 1;
    e.radius = ([1.0, 0.95, 1.45, 1.0, 1.45, 1.05, 1.2][kind] ?? 1);
    this.emit();
    return { x: e.x, z: e.z, hp: e.hp, kind: e.kind };
  }

  debugSetEnemyHp(index: number, hp: number): void {
    const e = this.enemies[index];
    if (!e) return;
    e.maxHp = Math.max(e.maxHp, hp);
    e.hp = Math.max(1, hp);
  }

  debugSetEnemyPos(index: number, x: number, z: number): void {
    const e = this.enemies[index];
    if (!e) return;
    e.x = x;
    e.z = z;
    e.prevX = x;
    e.prevZ = z;
    e.vx = 0;
    e.vz = 0;
    e.debugAnchorX = x;
    e.debugAnchorZ = z;
  }

  debugClearEnemyAnchors(): void {
    for (const enemy of this.enemies) {
      enemy.debugAnchorX = null;
      enemy.debugAnchorZ = null;
    }
  }

  debugHoldWaveSpawns(): void {
    this.spawnedCount = this.waveQuota;
    this.waveSpawnDelay = 999;
    this.spawnTimer = 999;
    for (const portal of this.portals) portal.active = false;
  }

  debugStunEnemies(duration = 30): void {
    const hold = Math.max(0, duration);
    for (const enemy of this.enemies) {
      enemy.freezeTimer = Math.max(enemy.freezeTimer, hold);
      enemy.vx = 0;
      enemy.vz = 0;
    }
  }

  debugOpenUpgradeSelection(keys?: UpgradeKey[]): void {
    if (this._state === 'title' || this._state === 'gameover' || this._state === 'victory') this.startRun();
    if (keys && keys.length > 0) {
      const choices: UpgradeSpec[] = [];
      for (const key of keys) {
        const spec = UPGRADES.find((upgrade) => upgrade.key === key);
        if (spec && !choices.includes(spec)) choices.push(spec);
      }
      for (const spec of UPGRADES) {
        if (choices.length >= 3) break;
        if (!choices.includes(spec)) choices.push(spec);
      }
      this.currentChoices = choices.slice(0, 3).map((upgrade) => ({ kind: 'upgrade' as const, upgrade }));
      this.upgradeRerolls = 0;
      this.upgradeScreenOffersDeal = false;
      this.stateTransition('upgrade');
      this.audio.stopMusic();
      this.input.reset();
      this.emit();
      return;
    }
    this.openUpgradeSelection();
  }

  debugCombatSnapshot(): {
    state: ScreenState;
    hp: number;
    px: number;
    pz: number;
    equippedWeapon: WeaponId;
    activeEvolution: EvolutionId | null;
    bulletCount: number;
    lastPlayerShotDamage: number;
    bullets: { x: number; z: number; vx: number; vz: number; style: number; pierce: number; isBranch: boolean; canBranch: boolean; volleyId: number; fromDrone: boolean; damage: number }[];
    enemies: { kind: number; x: number; z: number; hp: number; freezeTimer: number; radius: number }[];
    burningZones: { x: number; z: number; radius: number; life: number; tickCd: number }[];
    ducks: { x: number; z: number }[];
    drones: { x: number; z: number }[];
    duckBlastCd: number[];
    pipelineHp: number;
  } {
    return {
      state: this._state,
      hp: this.hp,
      px: this.px,
      pz: this.pz,
      equippedWeapon: this.career.data.equippedWeapon,
      activeEvolution: this.debugEvolutionSnapshot().active,
      bulletCount: this.bullets.length,
      lastPlayerShotDamage: this.lastPlayerShotDamage,
      bullets: this.bullets.map((b) => ({
        x: b.x,
        z: b.z,
        vx: b.vx,
        vz: b.vz,
        style: b.style,
        pierce: b.pierce,
        isBranch: b.isBranch,
        canBranch: b.canBranch,
        volleyId: b.volleyId,
        fromDrone: b.fromDrone,
        damage: b.damage,
      })),
      enemies: this.enemies.map((e) => ({
        kind: e.kind,
        x: e.x,
        z: e.z,
        hp: e.hp,
        freezeTimer: e.freezeTimer,
        radius: e.radius,
      })),
      burningZones: this.burningZones.filter((z) => z.active).map((z) => ({
        x: z.x,
        z: z.z,
        radius: z.radius,
        life: z.life,
        tickCd: z.tickCd,
      })),
      ducks: Array.from({ length: this.upgrades.ducks ?? 0 }, (_, i) => {
        const ducks = this.upgrades.ducks ?? 0;
        const a = this.ambientTime * 3.6 + (i / ducks) * Math.PI * 2;
        return { x: this.px + Math.sin(a) * 3.3, z: this.pz + Math.cos(a) * 3.3 };
      }),
      drones: Array.from({ length: this.upgrades.drones ?? 0 }, (_, i) => {
        const drones = this.upgrades.drones ?? 0;
        const a = -this.ambientTime * 2.4 + (i / drones) * Math.PI * 2;
        return { x: this.px + Math.sin(a) * 2.5, z: this.pz + Math.cos(a) * 2.5 };
      }),
      duckBlastCd: this.duckBlastCd.slice(),
      pipelineHp: this.pipelineHp,
    };
  }

  debugBossSnapshot(): {
    active: boolean;
    name: string;
    hp: number;
    maxHp: number;
    wave: number;
    gameTime: number;
    paused: boolean;
    intro: boolean;
    introTimer: number;
    phase: number;
    phaseShiftTimer: number;
    invulnerable: boolean;
    invulnLabel: string | null;
    phaseFlash: boolean;
    line: string | null;
    finisher: boolean;
    finisherTimer: number;
    barVisible: boolean;
    state: string;
    cd: number;
    x: number;
    z: number;
    pendingPortals: number;
    enemyCount: number;
    enemyBulletCount: number;
    nextVolleyId: number;
    volleyCount: number;
    dpsWindowSec: number;
    dpsThreshold: number;
    dpsSum: number;
    dpsSamples: { t: number; amount: number }[];
    lastDamage: BossDamageCalc | null;
    nextWaveThreats: { text: string; fresh: boolean }[];
  } {
    return {
      active: this.bossActive,
      name: this.bossName,
      hp: this.bossHp,
      maxHp: this.bossMaxHp,
      wave: this.wave,
      gameTime: this.runTime,
      paused: this._state === 'paused',
      intro: this.bossIntroActive(),
      introTimer: this.bossIntroTimer,
      phase: this.bossActive ? this.bossPhase : 0,
      phaseShiftTimer: this.bossPhaseShiftTimer,
      invulnerable: this.bossIsInvulnerable(),
      invulnLabel: this.bossInvulnLabel(),
      phaseFlash: this.bossHpFlash > 0,
      line: this.bossLineTimer > 0 ? this.bossLine : null,
      finisher: this.bossFinisherTimer > 0,
      finisherTimer: this.bossFinisherTimer,
      barVisible: this.bossActive,
      state: this.bossState,
      cd: this.bossCd,
      x: this.bossX,
      z: this.bossZ,
      pendingPortals: this.pendingPortalCount(),
      enemyCount: this.enemies.length,
      enemyBulletCount: this.eBullets.length,
      nextVolleyId: this.nextVolleyId,
      volleyCount: this.bossVolleyHits.size,
      dpsWindowSec: BOSS_DPS_WINDOW_SEC,
      dpsThreshold: this.bossMaxHp * BOSS_DPS_PER_SEC_RATIO * BOSS_DPS_WINDOW_SEC,
      dpsSum: this.bossDpsWindowSum(),
      dpsSamples: this.bossDpsSamples.map((sample) => ({ t: sample.t, amount: sample.amount })),
      lastDamage: this.lastBossDamageCalc ? { ...this.lastBossDamageCalc } : null,
      nextWaveThreats: this.forecastWaveThreats(this.wave + 1),
    };
  }

  debugBossName(): string {
    return this.bossName;
  }

  debugLastBossDamage(): BossDamageCalc | null {
    return this.lastBossDamageCalc ? { ...this.lastBossDamageCalc } : null;
  }

  debugBossDpsBuffer(): {
    gameTime: number;
    paused: boolean;
    windowSec: number;
    threshold: number;
    sum: number;
    samples: { t: number; amount: number }[];
    volleyCount: number;
    nextVolleyId: number;
  } {
    return {
      gameTime: this.runTime,
      paused: this._state === 'paused',
      windowSec: BOSS_DPS_WINDOW_SEC,
      threshold: this.bossMaxHp * BOSS_DPS_PER_SEC_RATIO * BOSS_DPS_WINDOW_SEC,
      sum: this.bossDpsWindowSum(),
      samples: this.bossDpsSamples.map((sample) => ({ t: sample.t, amount: sample.amount })),
      volleyCount: this.bossVolleyHits.size,
      nextVolleyId: this.nextVolleyId,
    };
  }

  debugSetBossHp(hp: number, maxHp?: number): void {
    if (!this.bossActive) return;
    if (maxHp !== undefined) this.bossMaxHp = Math.max(1, maxHp);
    this.bossHp = Math.max(0, Math.min(this.bossMaxHp, hp));
    this.emit();
  }

  debugSetBossHpRatio(ratio: number): void {
    if (!this.bossActive) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    this.bossHp = this.bossMaxHp * clamped;
    this.applyBossPhaseThresholds();
    this.emit();
  }

  debugSkipBossIntro(): void {
    if (!this.bossActive || this.bossIntroTimer <= 0) return;
    this.bossIntroTimer = 0;
    this.bossState = 'idle';
    this.bossCd = this.gradeBossCd(BOSS_FIRST_ATTACK_CD);
    this.emit();
  }

  debugBossPresentation(): {
    barVisible: boolean;
    phase: number;
    invulnerable: boolean;
    invulnLabel: string | null;
    phaseFlash: boolean;
    line: string | null;
    finisher: boolean;
    finisherTimer: number;
    bannerTitle: string | null;
    bannerTimer: number;
    camPunch: number;
  } {
    return {
      barVisible: this.bossActive,
      phase: this.bossActive ? this.bossPhase : 0,
      invulnerable: this.bossIsInvulnerable(),
      invulnLabel: this.bossInvulnLabel(),
      phaseFlash: this.bossHpFlash > 0,
      line: this.bossLineTimer > 0 ? this.bossLine : null,
      finisher: this.bossFinisherTimer > 0,
      finisherTimer: this.bossFinisherTimer,
      bannerTitle: this.bannerTimer > 0 ? this.bannerData?.title ?? null : null,
      bannerTimer: this.bannerTimer,
      camPunch: this.camPunch,
    };
  }

  debugKillBoss(): void {
    if (!this.bossActive || this.bossFinisherTimer > 0) return;
    this.bossIntroTimer = 0;
    this.bossPhaseShiftTimer = 0;
    this.bossPhase = 3;
    this.bossHp = 1;
    this.damageBoss(99999, this.bossX, this.bossZ);
    this.emit();
  }

  debugDamageBossVolley(hitCount: number, hitDamage: number): {
    hits: BossDamageCalc[];
    last: BossDamageCalc | null;
    hp: number;
    maxHp: number;
  } | null {
    if (this._state !== 'playing' && this._state !== 'paused') this.startRun();
    if (!this.bossActive) return null;
    const count = Math.max(0, Math.floor(hitCount));
    const damage = Math.max(0, hitDamage);
    const volleyId = this.allocPlayerVolleyId();
    const hits: BossDamageCalc[] = [];
    for (let i = 0; i < count; i++) {
      if (!this.bossActive) break;
      this.damageBoss(damage, this.bossX, this.bossZ, volleyId);
      if (this.lastBossDamageCalc) hits.push({ ...this.lastBossDamageCalc });
    }
    this.emit();
    return {
      hits,
      last: this.lastBossDamageCalc ? { ...this.lastBossDamageCalc } : null,
      hp: this.bossHp,
      maxHp: this.bossMaxHp,
    };
  }

  // ───────────────────────── State helpers ─────────────────────────

  private stateTransition(next: ScreenState): void {
    this._state = next;
    this.input.gameplayKeys = next === 'playing';
  }

  private clearFocus(): void {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  private isTouchDevice(): boolean {
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 820;
  }

  private emitSoon(): void {
    this.hudEmitTimer = Math.min(this.hudEmitTimer, 0.03);
  }

  private showBanner(title: string, subtitle: string, tone: 'lime' | 'coral' | 'cyan', dur = 2.6): void {
    this.bannerData = { id: this.bannerId++, title, subtitle, tone };
    this.bannerTimer = dur;
  }

  private clearActiveThreats(): void {
    this.clearEvolutionRuntime();
    while (this.enemies.length) this.releaseEnemyAt(this.enemies.length - 1);
    while (this.bullets.length) this.releaseBulletAt(this.bullets.length - 1);
    while (this.eBullets.length) this.releaseEnemyBulletAt(this.eBullets.length - 1);
    for (const p of this.portals) p.active = false;
    this.bossActive = false;
    this.bossRig.root.visible = false;
    this.resetBossEncounter();
    for (const v of this.vents) v.active = false;
    this.pendingBombBlasts.length = 0;
  }

  private clearWorld(): void {
    this.clearActiveThreats();
    while (this.pickups.length) this.releasePickupAt(this.pickups.length - 1);
    while (this.particles.length) this.releaseParticleAt(this.particles.length - 1);
    for (const l of this.labels) l.active = false;
    for (const r of this.shockRings) {
      r.active = false;
      r.mesh.visible = false;
    }
    this.currentChoices = [];
    this.bannerTimer = 0;
    this.resetIncidentRunState();
    this.resetEvolutions();
    this.resetDeals();
    this.clearEvolutionRuntime();
    this.resetStageToDev();
    this.clearEnvironmentObjects();
    this.clearGateRuntime(true);
    // Death hides the player mesh — always restore it whenever the world is cleared/restarted
    this.playerRig.root.visible = true;
    this.playerRig.body.visible = true;
    this.playerRig.body.rotation.set(0, 0, 0);
    this.playerRig.body.position.y = 0;
  }

  private setupTitleScene(): void {
    this.px = 4.6;
    this.pz = 1.8;
    this.prevPx = 4.6;
    this.prevPz = 1.8;
    this.hp = this.maxHp = DIFFICULTIES[this.difficulty].playerHp;
    this.playerRig.root.visible = true;
    // Ambient wandering bugs (non-hostile on title screen)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const e = this.spawnEnemy(i % 4 === 0 ? K_RUNNER : i % 5 === 0 ? K_MERGE : K_NULL, Math.sin(a) * 15, Math.cos(a) * 15 - 2, false);
      if (e) {
        e.state = 99; // ambient wander marker
        e.seed = i * 1.7;
      }
    }
  }

  private rootkitLandingReady(e: Enemy): boolean {
    return Math.hypot(e.lx, e.lz) > 1.5;
  }

  private pickRootkitLanding(e: Enemy): void {
    if (this.rootkitLandingReady(e)) return;
    for (let a = 0; a < 6; a++) {
      const ang = this.rand() * Math.PI * 2;
      const d = 10.5 + this.rand() * 2.5;
      const tx = this.px + Math.sin(ang) * d;
      const tz = this.pz + Math.cos(ang) * d;
      if (Math.hypot(tx - e.x, tz - e.z) > 6 && Math.hypot(tx, tz) < ARENA_RADIUS - 2 && !this.coverBlocked(tx, tz, 0.3)) {
        e.lx = tx;
        e.lz = tz;
        return;
      }
      e.lx = Math.sin(ang) * 16;
      e.lz = Math.cos(ang) * 16;
    }
  }

  private runnerTelegraphVisible(e: Enemy): boolean {
    if (e.kind !== K_RUNNER) return false;
    if (e.state === 1) return true;
    const lead = this.telegraphLeadSec();
    if (lead <= 0 || e.state !== 0 || e.speed <= 0) return false;
    const dist = Math.hypot(e.x - this.px, e.z - this.pz);
    return dist > 11.5 && (dist - 11.5) / e.speed <= lead;
  }

  private bombTelegraphVisible(e: Enemy): boolean {
    if (e.kind !== K_BOMB) return false;
    if (e.state === 1) return true;
    const lead = this.telegraphLeadSec();
    if (lead <= 0 || e.state !== 0 || e.speed <= 0) return false;
    const dist = Math.hypot(e.x - this.px, e.z - this.pz);
    return dist > 9.5 && dist <= 9.5 + e.speed * lead;
  }

  private rootkitTelegraphVisible(e: Enemy): boolean {
    if (e.kind !== K_ROOTKIT) return false;
    if (e.state === 1) return true;
    const lead = this.telegraphLeadSec();
    return lead > 0 && e.state === 0 && e.timer < 1.15 + lead;
  }

  private bossTelegraphVisible(): boolean {
    if (!this.bossActive) return false;
    if (this.bossState.startsWith('windup')) return true;
    const lead = this.telegraphLeadSec();
    return lead > 0 && this.bossState === 'idle' && this.bossCd <= lead && this.bossIntroTimer <= 0 && this.bossPhaseShiftTimer <= 0;
  }

  private bossChargeTelegraphVisible(): boolean {
    if (!this.bossActive) return false;
    if (this.bossState === 'windupCharge') return true;
    if (!this.bossTelegraphVisible() || this.bossState !== 'idle') return false;
    return this.bossAttackIdx % 3 === 1;
  }

  private coverBlocked(x: number, z: number, clearance = COVER_SPAWN_CLEARANCE): boolean {
    return pointHitsAnyCover(x, z, this.covers, clearance);
  }

  private relocateFromCovers(x: number, z: number, radius: number): { x: number; z: number } {
    if (!pointHitsAnyCover(x, z, this.covers, 0, radius)) return { x, z };
    for (let attempt = 0; attempt < 12; attempt++) {
      const a = this.rand() * Math.PI * 2;
      const d = 1.6 + attempt * 0.7;
      let nx = x + Math.sin(a) * d;
      let nz = z + Math.cos(a) * d;
      const r = Math.hypot(nx, nz);
      if (r > ARENA_RADIUS - 1.2) {
        nx = (nx / r) * (ARENA_RADIUS - 1.2);
        nz = (nz / r) * (ARENA_RADIUS - 1.2);
      }
      if (!pointHitsAnyCover(nx, nz, this.covers, 0.2, radius)) return { x: nx, z: nz };
    }
    return resolveCoverCollision(x, z, radius + 0.2, this.covers);
  }

  private syncCoverMeshes(): void {
    const rackVisible = this.stageId === 'staging' && this.covers.length === 4;
    const columnVisible = this.stageId === 'prod' && this.covers.length === 4;
    this.rackCoverMesh.count = rackVisible ? 4 : 0;
    this.columnCoverMesh.count = columnVisible ? 4 : 0;
    const mesh = rackVisible ? this.rackCoverMesh : this.columnCoverMesh;
    if (!rackVisible && !columnVisible) return;
    for (let i = 0; i < this.covers.length; i++) {
      const cover = this.covers[i];
      this.dummy.position.set(cover.x, 0, cover.z);
      this.dummy.rotation.set(0, cover.yaw, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      mesh.setMatrixAt(i, this.dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  private resetEnvironmentHazards(): void {
    this.scannerCd = firstScannerDelayForWave(this.wave);
    this.scannerPhase = 'idle';
    this.scannerTimer = 0;
    this.scannerBeam = null;
    this.scannerHitThisPass = false;
    this.sectorCd = SECTOR_INTERVAL;
    this.sectorPhase = 'idle';
    this.sectorTimer = 0;
    this.sectorIndex = -1;
    this.sectorTickCd = 0;
    this.conveyorLanes = [
      { axis: 'x', dir: this.rand() < 0.5 ? 1 : -1, warning: false },
      { axis: 'z', dir: this.rand() < 0.5 ? 1 : -1, warning: false },
    ];
    this.conveyorTimers = [CONVEYOR_INTERVAL, CONVEYOR_INTERVAL];
    this.syncEnvironmentVisuals();
  }

  private syncEnvironmentToStage(): void {
    this.covers = coversForStage(this.stageId);
    this.resetEnvironmentHazards();
    this.syncCoverMeshes();
    if (this.stageId === 'preprod' && this.wave >= getStage('preprod').startWave && !this.gatePhase) {
      this.announceNewThreat(
        'conveyor',
        'НОВАЯ УГРОЗА: КОНВЕЙЕР',
        'Полосы через центр толкают вдоль оси и меняют направление после предупреждения',
        'cyan',
      );
    }
  }

  private clearEnvironmentObjects(): void {
    this.covers = [];
    this.rackCoverMesh.count = 0;
    this.columnCoverMesh.count = 0;
    this.scannerPhase = 'idle';
    this.scannerBeam = null;
    this.sectorPhase = 'idle';
    this.sectorIndex = -1;
    this.lastSectorIndex = null;
    this.syncEnvironmentVisuals();
  }

  private clearGateRuntime(clearEffect: boolean): void {
    this.gatePhase = false;
    this.gates = [];
    this.gateTimer = 0;
    this.gateBonusUpgradePick = false;
    for (const mesh of this.gateMeshes) mesh.visible = false;
    if (clearEffect) {
      this.selectedGate = null;
      this.activeGateEffect = null;
      this.freeReroll = false;
    }
  }

  private hudEnvironmentObjects(): HudEnvironmentObject[] {
    const objects: HudEnvironmentObject[] = [];
    for (const cover of this.covers) {
      objects.push({
        kind: this.stageId === 'prod' ? 'column' : 'rack',
        x: cover.x,
        z: cover.z,
        active: true,
        warning: false,
      });
    }
    if (this.stageId === 'staging' && this.scannerPhase !== 'idle' && this.scannerBeam) {
      objects.push({
        kind: 'scanner',
        x: this.scannerBeam.originX,
        z: this.scannerBeam.originZ,
        active: this.scannerPhase === 'active',
        warning: this.scannerPhase === 'warn',
      });
    }
    if (this.stageId === 'preprod') {
      if (this.sectorPhase !== 'idle' && this.sectorIndex >= 0) {
        objects.push({
          kind: 'sector',
          x: 0,
          z: 0,
          active: this.sectorPhase === 'active',
          warning: this.sectorPhase === 'warn',
        });
      }
      for (const lane of this.conveyorLanes) {
        objects.push({
          kind: 'conveyor',
          x: lane.axis === 'x' ? lane.dir : 0,
          z: lane.axis === 'z' ? lane.dir : 0,
          active: true,
          warning: lane.warning,
        });
      }
    }
    return objects;
  }

  private syncEnvironmentVisuals(): void {
    this.syncCoverMeshes();
    const showScanner = this.stageId === 'staging' && this.scannerBeam && this.scannerPhase !== 'idle' && !this.gatePhase;
    if (showScanner && this.scannerBeam) {
      const beam = this.scannerBeam;
      const yaw = Math.atan2(beam.dirX, beam.dirZ);
      const length = ARENA_RADIUS * 2.15;
      const mesh = this.scannerPhase === 'active' ? this.scannerBeamMesh : this.scannerWarnMesh;
      this.scannerWarnMesh.visible = this.scannerPhase === 'warn';
      this.scannerBeamMesh.visible = this.scannerPhase === 'active';
      mesh.position.set(beam.originX, 0.06, beam.originZ);
      mesh.rotation.set(-Math.PI / 2, 0, -yaw);
      mesh.scale.set(beam.width, length, 1);
    } else {
      this.scannerWarnMesh.visible = false;
      this.scannerBeamMesh.visible = false;
    }

    const showSectors = this.stageId === 'preprod';
    for (let i = 0; i < this.sectorMeshes.length; i++) {
      const mesh = this.sectorMeshes[i];
      mesh.visible = showSectors;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      if (!showSectors) {
        mat.opacity = 0;
        continue;
      }
      if (this.sectorIndex === i && this.sectorPhase === 'warn') {
        mat.color.setHex(0xffd43b);
        mat.opacity = 0.18 + Math.abs(Math.sin(this.ambientTime * 10)) * 0.22;
      } else if (this.sectorIndex === i && this.sectorPhase === 'active') {
        mat.color.setHex(0xff4b63);
        mat.opacity = 0.34;
      } else {
        mat.color.setHex(0xffb020);
        mat.opacity = 0.05;
      }
    }

    const showConveyors = this.stageId === 'preprod';
    for (let i = 0; i < this.conveyorMeshes.length; i++) {
      const mesh = this.conveyorMeshes[i];
      mesh.visible = showConveyors;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      const lane = this.conveyorLanes[i];
      mat.opacity = showConveyors ? (lane?.warning ? 0.46 : 0.3) : 0;
      mat.color.setHex(lane?.warning ? 0xffa928 : 0xffd43b);
    }
  }

  private environmentTimersRun(): boolean {
    return this._state === 'playing' && !this.gatePhase;
  }

  private updateEnvironment(dt: number): void {
    if (!this.environmentTimersRun()) {
      this.syncEnvironmentVisuals();
      return;
    }
    if (this.stageId === 'staging') this.updateScanner(dt);
    if (this.stageId === 'preprod') {
      this.updateSectors(dt);
      this.updateConveyors(dt);
    }
    this.syncEnvironmentVisuals();
  }

  private updateScanner(dt: number): void {
    if (this.scannerPhase === 'idle') {
      this.scannerCd -= dt;
      if (this.scannerCd <= 0) {
        this.scannerBeam = pickScannerBeam(this.rand);
        this.scannerPhase = 'warn';
        this.scannerTimer = SCANNER_WARN_DURATION;
        this.scannerHitThisPass = false;
        this.announceNewThreat(
          'scanner',
          'НОВАЯ УГРОЗА: СКАНЕР АВТОТЕСТОВ',
          'Сначала полоса на полу, затем луч. Рывок проходит сквозь луч без урона',
          'cyan',
        );
      }
      return;
    }
    this.scannerTimer -= dt;
    if (this.scannerPhase === 'warn' && this.scannerTimer <= 0) {
      this.scannerPhase = 'active';
      this.scannerTimer = SCANNER_ACTIVE_DURATION;
      this.audio.sfx('scanner');
      return;
    }
    if (this.scannerPhase === 'active') {
      if (
        this.scannerBeam
        && !this.scannerHitThisPass
        && this.dashTimer <= 0
        && pointHitsScannerBeam(this.px, this.pz, this.scannerBeam, PLAYER_COVER_RADIUS)
      ) {
        this.scannerHitThisPass = true;
        this.damagePlayer(this.gradeEnvDamage(SCANNER_DAMAGE * DIFFICULTIES[this.difficulty].dmgMul), 'scanner');
      }
      if (this.scannerTimer <= 0) {
        this.scannerPhase = 'idle';
        this.scannerBeam = null;
        this.scannerCd = SCANNER_INTERVAL;
      }
    }
  }

  private updateSectors(dt: number): void {
    if (this.sectorPhase === 'idle') {
      this.sectorCd -= dt;
      if (this.sectorCd <= 0) {
        this.sectorIndex = pickDisabledSector(this.rand, this.lastSectorIndex);
        this.lastSectorIndex = this.sectorIndex;
        this.sectorPhase = 'warn';
        this.sectorTimer = SECTOR_WARN_DURATION;
        this.announceNewThreat(
          'sector',
          'НОВАЯ УГРОЗА: ОТКЛЮЧАЕМЫЙ СЕКТОР',
          'Мигающий сектор пола скоро погаснет и начнёт бить током. Уйди или сделай рывок',
          'coral',
        );
      }
      return;
    }
    this.sectorTimer -= dt;
    if (this.sectorPhase === 'warn' && this.sectorTimer <= 0) {
      this.sectorPhase = 'active';
      this.sectorTimer = SECTOR_ACTIVE_DURATION;
      this.sectorTickCd = 0;
      return;
    }
    if (this.sectorPhase === 'active') {
      this.sectorTickCd -= dt;
      if (
        this.sectorTickCd <= 0
        && this.dashTimer <= 0
        && sectorIndexAt(this.px, this.pz) === this.sectorIndex
      ) {
        this.sectorTickCd = SECTOR_TICK;
        this.damagePlayer(this.gradeEnvDamage(SECTOR_DAMAGE * DIFFICULTIES[this.difficulty].dmgMul), 'sector');
      }
      if (this.sectorTimer <= 0) {
        this.sectorPhase = 'idle';
        this.sectorIndex = -1;
        this.sectorCd = SECTOR_INTERVAL;
      }
    }
  }

  private updateConveyors(dt: number): void {
    for (let i = 0; i < this.conveyorLanes.length; i++) {
      this.conveyorTimers[i] -= dt;
      const lane = this.conveyorLanes[i];
      lane.warning = this.conveyorTimers[i] <= CONVEYOR_WARN_DURATION && this.conveyorTimers[i] > 0;
      if (this.conveyorTimers[i] <= 0) {
        lane.dir = lane.dir === 1 ? -1 : 1;
        lane.warning = false;
        this.conveyorTimers[i] = CONVEYOR_INTERVAL;
      }
    }
    void dt;
  }

  private applyConveyorPush(x: number, z: number, dt: number): { x: number; z: number } {
    if (this.stageId !== 'preprod' || this.gatePhase) return { x, z };
    const push = conveyorPush(x, z, this.conveyorLanes);
    return { x: x + push.vx * dt, z: z + push.vz * dt };
  }

  private beginNextWave(): void {
    const previousStage = this.stageId;
    this.wave++;
    this.prepareWave();
    this.stateTransition('playing');
    this.input.clearActions();
    this.audio.setStageTheme(this.stageId);
    this.audio.startMusic();
    this.audio.setIntensity(Math.min(1, 0.18 + this.wave * 0.07), false);
    this.audio.sfx('wave');
    const title = isBossWave(this.wave) ? `БОСС · ВОЛНА ${this.wave}` : `ВОЛНА ${this.wave}`;
    const localWave = localWaveForWave(this.wave);
    const sub = WAVE_TITLES[Math.min(WAVE_TITLES.length - 1, localWave - 1)] ?? 'Серверная ночь продолжается';
    const tone = isBossWave(this.wave) ? 'coral' : 'lime';
    if (this.bannerTimer > 0.15 || this.pendingBanners.length > 0) {
      this.pendingBanners.push({ title, sub, tone });
    } else {
      this.showBanner(title, sub, tone, 3.0);
    }
    if (this.stageId !== previousStage || (isFirstWaveOfStage(this.wave) && this.wave > 1)) {
      const stage = getStage(this.stageId);
      this.pendingBanners.push({ title: stage.name.toUpperCase(), sub: stage.rule, tone: 'cyan' });
      this.audio.sfx('stageChange');
    }
    this.clearFocus();
    this.emit();
  }

  private beginWaveAfterGate(): void {
    this.beginNextWave();
  }

  private openGateSelection(): void {
    this.clearActiveThreats();
    this.gatePhase = true;
    this.selectedGate = null;
    this.freeReroll = false;
    this.gates = placeGates(this.rand);
    this.gateTimer = GATE_TIMEOUT;
    this.stateTransition('playing');
    this.input.clearActions();
    this.syncGateMeshes();
    this.hintText = 'Забеги в один из шлюзов';
    this.audio.setStageTheme(this.stageId);
    this.audio.startMusic();
    this.audio.sfx('gateOpen');
    this.showBanner('ЭТАП ЗАЧИЩЕН', 'Выбери шлюз', 'lime', 3.0);
    this.clearFocus();
    this.emit();
  }

  private syncGateMeshes(): void {
    for (let i = 0; i < this.gateMeshes.length; i++) {
      const mesh = this.gateMeshes[i];
      const gate = this.gates[i];
      if (!this.gatePhase || !gate) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.position.set(gate.x, 0, gate.z);
      mesh.rotation.y = this.ambientTime * 0.7;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.emissive.setHex(gate.id === 'urgentPatch' ? 0xff4b63 : 0xc6ff3e);
    }
  }

  private updateGatePhase(dt: number): void {
    if (!this.gatePhase) return;
    this.gateTimer -= dt;
    this.syncGateMeshes();
    for (const gate of this.gates) {
      if (Math.hypot(this.px - gate.x, this.pz - gate.z) < GATE_ENTER_RADIUS) {
        this.enterGate(gate.id);
        return;
      }
    }
    if (this.gateTimer <= 0) {
      const nearest = nearestGate(this.px, this.pz, this.gates);
      if (nearest) this.enterGate(nearest.id);
    }
  }

  private enterGate(id: GateId): void {
    if (!this.gatePhase) return;
    this.selectedGate = id;
    this.activeGateEffect = id;
    this.gatePhase = false;
    this.gates = [];
    this.gateTimer = 0;
    for (const mesh of this.gateMeshes) mesh.visible = false;
    this.beginStageChange(nextStageAfterWave(this.wave), true);
    this.syncEnvironmentToStage();
    this.audio.setStageTheme(this.stageId);
    this.audio.sfx('gateEnter');
    this.hintText = null;
    const gate = getGate(id);
    const gateTone = id === 'urgentPatch' ? 'coral' : 'lime';
    if (id === 'coffeeRoom') {
      this.showBanner(gate.name.toUpperCase(), gate.shortEffect, gateTone, 2.8);
    } else {
      this.pendingBanners.push({ title: gate.name.toUpperCase(), sub: gate.shortEffect, tone: gateTone });
    }
    if (id === 'coffeeRoom') {
      this.hp = this.maxHp;
      this.freeReroll = true;
      this.beginWaveAfterGate();
      return;
    }
    this.freeReroll = false;
    this.gateBonusUpgradePick = true;
    this.upgradeRerolls = 0;
    this.upgradeScreenOffersDeal = false;
    this.currentChoices = this.buildUpgradeChoices(false);
    this.stateTransition('upgrade');
    this.audio.stopMusic();
    this.audio.sfx('wave');
    this.input.reset();
    this.clearFocus();
    this.emit();
  }

  private prepareWave(): void {
    this.syncStageToWave();
    this.syncEnvironmentToStage();
    this.clearGateRuntime(false);
    this.career.noteMax('bestWaveEver', this.wave);
    this.career.noteMax('bestLoop', loopForWave(this.wave));
    this.checkCareerMerits();
    this.ventSpawnTimer = this.ventIntervalForWave(Math.max(5.5, 9.5 - this.wave * 0.25));
    this.killsInWave = 0;
    this.spawnedCount = 0;
    this.waveQuota = 18 + this.wave * 7;
    if (this.isProdCreditPaybackWave() && !isBossWave(this.wave)) {
      this.waveQuota = Math.round(this.waveQuota * PROD_CREDIT_QUOTA_MUL);
    }
    this.spawnTimer = 0.5;
    this.waveSpawnDelay = 1.4;
    this.bossSpawned = false;
    this.minionTimer = 4.2;
    // Opening wave pads appear immediately so the first 20 seconds have zero dead time
    if (this.wave % 5 !== 0) {
      const initial = Math.min(this.waveQuota, 5 + Math.min(5, this.wave));
      for (let i = 0; i < initial; i++) {
        const a = (i / initial) * Math.PI * 2 + this.rand() * 0.4;
        const d = 12.5 + this.rand() * 3.5;
        let x = this.px + Math.sin(a) * d;
        let z = this.pz + Math.cos(a) * d;
        const r = Math.hypot(x, z);
        if (r > ARENA_RADIUS - 1.5) {
          x = (x / r) * (ARENA_RADIUS - 1.5);
          z = (z / r) * (ARENA_RADIUS - 1.5);
        }
        this.queuePortal(this.pickEnemyKind(), x, z, 1.05);
        this.spawnedCount++;
      }
    }
    this.secondWindReady = (this.upgrades.secondwind ?? 0) > 0;
    this.clearEvolutionRuntime();
    this.resetBossEncounter();
    this.beginWaveIncident();
    this.applyPendingElitePenalty();
    this.applyDealWaveStartEffects();
    this.applyGradeWaveStartEffects();
  }

  private resetStageToDev(): void {
    this.stageId = 'dev';
    const theme = getStage('dev').visualTheme;
    this.stageFromTheme = theme;
    this.stageToTheme = theme;
    this.stageAppliedTheme = theme;
    this.stageTransitionElapsed = STAGE_TRANSITION_DURATION;
    this.stageTransitionActive = false;
    this.applyCurrentStageTheme(true);
    this.audio.setStageTheme('dev');
    this.clearEnvironmentObjects();
    this.clearGateRuntime(true);
  }

  private syncStageToWave(): void {
    this.beginStageChange(stageIdForWave(this.wave), true);
  }

  private beginStageChange(id: StageId, animate: boolean): void {
    if (id === this.stageId && !this.stageTransitionActive) {
      this.applyCurrentStageTheme();
      this.audio.setStageTheme(id);
      return;
    }
    const next = getStage(id).visualTheme;
    if (!animate || id === this.stageId) {
      this.stageId = id;
      this.stageFromTheme = next;
      this.stageToTheme = next;
      this.stageAppliedTheme = next;
      this.stageTransitionElapsed = STAGE_TRANSITION_DURATION;
      this.stageTransitionActive = false;
      this.applyCurrentStageTheme(true);
      this.audio.setStageTheme(id);
      return;
    }
    this.stageFromTheme = this.stageAppliedTheme;
    this.stageToTheme = next;
    this.stageId = id;
    this.stageTransitionElapsed = 0;
    this.stageTransitionActive = true;
    this.applyCurrentStageTheme(true);
    this.audio.setStageTheme(id);
  }

  private advanceStageTransition(dt: number): void {
    if (!this.stageTransitionActive) return;
    this.stageTransitionElapsed = Math.min(STAGE_TRANSITION_DURATION, this.stageTransitionElapsed + dt);
    if (this.stageTransitionElapsed >= STAGE_TRANSITION_DURATION) {
      this.stageTransitionElapsed = STAGE_TRANSITION_DURATION;
      this.stageTransitionActive = false;
      this.stageFromTheme = this.stageToTheme;
      this.stageAppliedTheme = this.stageToTheme;
    }
    this.applyCurrentStageTheme();
  }

  private applyCurrentStageTheme(redrawFloor = false): void {
    const progress = this.stageTransitionActive
      ? Math.min(1, this.stageTransitionElapsed / STAGE_TRANSITION_DURATION)
      : 1;
    const theme = this.stageTransitionActive
      ? lerpStageTheme(this.stageFromTheme, this.stageToTheme, progress)
      : this.stageToTheme;
    this.stageAppliedTheme = theme;
    applyEnvironmentTheme(this.env, {
      ...theme,
      id: this.stageToTheme.id,
      floorPaint: this.stageToTheme.floorPaint,
      floorLabel: this.stageToTheme.floorLabel,
    }, { redrawFloor });
    if (this.scene.background instanceof THREE.Color) this.scene.background.setHex(theme.background);
    else this.scene.background = new THREE.Color(theme.background);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(theme.fog);
      this.scene.fog.density = theme.fogDensity;
    }
    this.hemiLight.color.setHex(theme.hemiSky);
    this.hemiLight.groundColor.setHex(theme.hemiGround);
    this.hemiLight.intensity = theme.hemiIntensity;
    this.keyLight.color.setHex(theme.keyColor);
    this.keyLight.intensity = theme.keyIntensity;
    this.rimLight.color.setHex(theme.rimLightColor);
    this.rimLight.intensity = theme.rimLightIntensity;
  }

  private dashMaxCooldown(): number {
    const lvl = this.upgrades.dash ?? 0;
    return 2.2 * Math.pow(0.78, lvl) * this.roleMods().dashCooldownMul;
  }

  private dashMaxCharges(): number {
    return this.takenDeals.has('legacyCrutch') ? LEGACY_CRUTCH_DASH_CHARGES : DEFAULT_DASH_CHARGES;
  }

  private comboMult(): number {
    return Math.min(8, 1 + Math.floor(this.combo / 8));
  }

  private resetEvolutions(): void {
    this.unlockedEvolutions.clear();
  }

  private resetDeals(): void {
    this.takenDeals.clear();
    this.tokenWallet = 0;
    this.tokensSpent = 0;
    this.upgradeRerolls = 0;
    this.upgradeScreenOffersDeal = false;
    this.creditUpgradePicksRemaining = 0;
    this.prodCreditPaybackAt = 0;
    this.prodCreditPaybackApplied = false;
    this.dashCharges = DEFAULT_DASH_CHARGES;
  }

  private takeDeal(id: DealId): void {
    const deal = getDealById(id);
    if (!deal || this.takenDeals.has(id)) return;
    this.takenDeals.add(id);
    this.applyDealEffects(id);
    this.announceDealTaken(deal);
  }

  private announceDealTaken(deal: DealDefinition): void {
    const payback = deal.id === 'prodCredit' && this.prodCreditPaybackAt > 0
      ? ` · Расплата на волне ${this.prodCreditPaybackAt}`
      : '';
    this.pendingBanners.push({
      title: `СДЕЛКА: ${deal.name.toUpperCase()}`,
      sub: `${deal.benefit} · Цена: ${deal.cost}${payback}`,
      tone: 'coral',
    });
  }

  private applyDealEffects(id: DealId): void {
    if (id === 'untested') {
      this.maxHp = Math.max(UNTESTED_MIN_MAX_HP, this.maxHp - UNTESTED_MAX_HP_PENALTY, 1);
      this.hp = Math.max(UNTESTED_MIN_HP, Math.min(this.hp, this.maxHp));
      return;
    }
    if (id === 'legacyCrutch') {
      if (this.dashCooldown <= 0) this.dashCharges = this.dashMaxCharges();
      else this.dashCharges = Math.min(this.dashCharges, this.dashMaxCharges());
      return;
    }
    if (id === 'prodCredit') {
      this.prodCreditPaybackAt = prodCreditPaybackWave(this.wave);
      this.prodCreditPaybackApplied = false;
    }
  }

  private playerProjectileDamageMul(): number {
    const dealMul = this.takenDeals.has('untested') ? UNTESTED_DAMAGE_MUL : 1;
    return dealMul * this.roleMods().projectileDamageMul;
  }

  private ventIntervalForWave(base: number): number {
    return this.takenDeals.has('fridayEvening') ? base * FRIDAY_EVENING_VENT_INTERVAL_MUL : base;
  }

  private isProdCreditPaybackWave(): boolean {
    return this.takenDeals.has('prodCredit')
      && this.prodCreditPaybackAt > 0
      && this.wave === this.prodCreditPaybackAt
      && !this.prodCreditPaybackApplied;
  }

  private activeGrade(): GradeId {
    return this._state === 'title' ? this.career.data.selectedGrade : this.runGrade;
  }

  private activeRole(): RoleId {
    return this._state === 'title' ? this.career.data.selectedRole : this.runRole;
  }

  private roleMods(): RoleModifiers {
    return getRole(this.activeRole()).modifiers;
  }

  private hudRoles(): HudRoleOption[] {
    const selected = this.career.data.selectedRole;
    return (['developer', 'qa', 'sre', 'security'] as RoleId[]).map((id) => {
      const spec = getRole(id);
      return {
        id,
        name: spec.name,
        perk: spec.perk,
        tradeoff: spec.tradeoff,
        unlockHint: spec.unlockHint,
        unlocked: this.career.isRoleOpen(id),
        selected: selected === id,
      };
    });
  }

  private telegraphLeadSec(): number {
    return this.roleMods().telegraphLeadSec;
  }

  private roleEnemyDamageMul(champion: boolean): number {
    const mods = this.roleMods();
    return champion ? mods.eliteDamageMul : mods.regularDamageMul;
  }

  private hudGrades(): HudGradeOption[] {
    const selected = this.career.data.selectedGrade;
    return (['sev4', 'sev3', 'sev2', 'sev1'] as GradeId[]).map((id) => {
      const spec = getGrade(id);
      return {
        id,
        sev: spec.sev,
        name: spec.name,
        rule: spec.rule,
        unlockHint: spec.unlockHint,
        unlocked: this.career.isGradeOpen(id),
        selected: selected === id,
      };
    });
  }

  private gradeHeal(amount: number): number {
    return this.runGrade === 'sev1' ? amount * SEV1_HEAL_MUL : amount;
  }

  private gradeEnvDamage(amount: number): number {
    const graded = this.runGrade === 'sev1' ? amount * SEV1_ENV_DAMAGE_MUL : amount;
    return graded * this.roleMods().envDamageMul;
  }

  private gradeBossCd(base: number): number {
    return this.runGrade === 'sev2' ? base / SEV2_BOSS_ATTACK_RATE_MUL : base;
  }

  private applyGradeWaveStartEffects(): void {
    if (this.runGrade !== 'sev3') return;
    if (isBossWave(this.wave) || this.wave < SEV3_ELITE_FROM_WAVE) return;
    for (let i = 0; i < SEV3_EXTRA_ELITES; i++) this.spawnChampionNearPlayer();
  }

  private applyDealWaveStartEffects(): void {
    if (this.takenDeals.has('legacyCrutch') && isLegacyCrutchEliteWave(this.wave)) {
      for (let i = 0; i < LEGACY_CRUTCH_ELITE_COUNT; i++) this.spawnChampionNearPlayer();
      this.audio.sfx('debt');
      this.pendingBanners.push({
        title: 'ЛЕГАСИ-КОСТЫЛЬ',
        sub: 'На этой волне вышла дополнительная элита',
        tone: 'coral',
      });
    }
    if (!this.isProdCreditPaybackWave()) return;
    const extra = isBossWave(this.wave) ? PROD_CREDIT_BOSS_ELITES : PROD_CREDIT_REGULAR_ELITES;
    for (let i = 0; i < extra; i++) this.spawnChampionNearPlayer();
    this.prodCreditPaybackApplied = true;
    this.audio.sfx('debt');
    this.pendingBanners.push({
      title: 'ПРОЦЕНТЫ ПО ДОЛГУ',
      sub: isBossWave(this.wave)
        ? 'Босс крепче на 25%, плюс элитный миньон'
        : 'Квота убийств выше на 30%, плюс две элиты',
      tone: 'coral',
    });
  }

  private spawnChampionNearPlayer(): void {
    for (let attempt = 0; attempt < 10; attempt++) {
      const a = this.rand() * Math.PI * 2;
      const d = 12 + this.rand() * 4;
      let x = this.px + Math.sin(a) * d;
      let z = this.pz + Math.cos(a) * d;
      const r = Math.hypot(x, z);
      if (r > ARENA_RADIUS - 1.5) {
        x = (x / r) * (ARENA_RADIUS - 1.5);
        z = (z / r) * (ARENA_RADIUS - 1.5);
      }
      if (Math.hypot(x - this.px, z - this.pz) < 8) continue;
      if (this.coverBlocked(x, z, 0.4)) continue;
      if (this.spawnEnemy(K_NULL, x, z, false, true)) return;
    }
    this.spawnEnemy(K_NULL, this.px + 12, this.pz, false, true);
  }

  private countActiveVents(): number {
    let n = 0;
    for (const v of this.vents) if (v.active) n++;
    return n;
  }

  private shouldOfferDealOnCurrentScreen(): boolean {
    if (this.bonusUpgradePick) return false;
    if (this.gateBonusUpgradePick) return false;
    if (this.creditUpgradePicksRemaining > 0) return false;
    if (!shouldOfferDealAfterWave(this.wave)) return false;
    return listRemainingDeals(this.takenDeals).length > 0;
  }

  private buildUpgradeChoices(offerDeal: boolean, forcedDealId?: DealId): HudChoiceCard[] {
    const remainingDeals = listRemainingDeals(this.takenDeals);
    const forcedDeal = forcedDealId ? getDealById(forcedDealId) : undefined;
    const canOfferDeal = offerDeal && (!!forcedDeal || remainingDeals.length > 0);
    const upgradeSlots = canOfferDeal ? 2 : 3;
    const pool = UPGRADES.filter((u) => (this.upgrades[u.key] ?? 0) < u.maxLevel);
    const upgrades: UpgradeSpec[] = [];
    const local = pool.slice();
    while (upgrades.length < upgradeSlots && local.length > 0) {
      const idx = Math.floor(this.rand() * local.length);
      upgrades.push(local[idx]);
      local.splice(idx, 1);
    }
    const coffeeFallback = UPGRADES.find((u) => u.key === 'maxhp')!;
    while (upgrades.length < upgradeSlots) upgrades.push(coffeeFallback);
    const choices: HudChoiceCard[] = upgrades.map((upgrade) => ({ kind: 'upgrade' as const, upgrade }));
    if (!canOfferDeal) {
      while (choices.length < 3) choices.push({ kind: 'upgrade', upgrade: coffeeFallback });
      return choices.slice(0, 3);
    }
    const deal = forcedDeal ?? pickDealToOffer(this.takenDeals, () => this.rand());
    if (!deal) {
      while (choices.length < 3) choices.push({ kind: 'upgrade', upgrade: coffeeFallback });
      return choices.slice(0, 3);
    }
    const slot = Math.min(choices.length, Math.floor(this.rand() * (choices.length + 1)));
    choices.splice(slot, 0, { kind: 'deal', deal });
    return choices.slice(0, 3);
  }

  private tryUnlockEvolutionForUpgrade(key: UpgradeKey): EvolutionDefinition | null {
    const evolution = getEvolutionForUpgrade(key);
    if (!evolution) return null;
    if (this.unlockedEvolutions.has(evolution.id)) return null;
    const level = this.upgrades[key] ?? 0;
    if (!isEvolutionUnlockMet(key, level)) return null;
    this.unlockedEvolutions.add(evolution.id);
    return evolution;
  }

  private announceEvolutionUnlock(evolution: EvolutionDefinition): void {
    this.audio.sfx('evolution');
    const weaponName = getWeaponSpec(evolution.weaponId).name;
    const title = evolution.name;
    const sub = `${weaponName} · ${evolution.shortDescription}`;
    if (this._state === 'playing' && this.bannerTimer <= 0.15 && this.pendingBanners.length === 0) {
      this.showBanner(title, sub, 'lime', 3.4);
    } else {
      this.pendingBanners.push({ title, sub, tone: 'lime' });
    }
  }

  private applyUpgrade(key: UpgradeKey): void {
    this.upgrades[key] = (this.upgrades[key] ?? 0) + 1;
    const unlocked = this.tryUnlockEvolutionForUpgrade(key);
    if (key === 'maxhp') {
      this.maxHp = Math.max(1, this.maxHp + 25 * this.roleMods().maxHpMul);
      this.hp = Math.min(this.maxHp, this.hp + this.gradeHeal(35));
    }
    if (key === 'secondwind') this.secondWindReady = true;
    this.addShockwave(this.px, this.pz, 6, 0xc6ff3e, 0.45);
    this.spawnBurst(this.px, 1.4, this.pz, 24, 0xc6ff3e, 10);
    if (unlocked) this.announceEvolutionUnlock(unlocked);
  }

  private openUpgradeSelection(): void {
    this.upgradeRerolls = 0;
    this.upgradeScreenOffersDeal = this.shouldOfferDealOnCurrentScreen();
    this.currentChoices = this.buildUpgradeChoices(this.upgradeScreenOffersDeal);
    this.stateTransition('upgrade');
    this.audio.stopMusic();
    this.audio.sfx('wave');
    this.input.reset();
    this.emit();
  }

  private onWaveCleared(): void {
    if (this._state !== 'playing') return;
    this.clearEvolutionRuntime();
    // Pop all remaining minions into confetti & shards — celebration payoff
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      this.spawnBurst(e.x, 1, e.z, 8, 0xc6ff3e, 8);
      this.spawnPickup(0, e.x, e.z, 15);
      this.releaseEnemyAt(i);
    }
    for (let i = 0; i < this.portals.length; i++) this.portals[i].active = false;
    const bonus = Math.round((300 + this.wave * 120) * DIFFICULTIES[this.difficulty].scoreMul);
    this.score += bonus;
    this.hp = Math.min(this.maxHp, this.hp + 14);
    this.awardXp(55 + this.wave * 12);
    for (const v of this.vents) v.active = false;
    this.resolveIncidentOnWaveClear();
    this.saveRecords();
    this.hotfix = Math.min(100, this.hotfix + 25);
    this.shake = Math.max(this.shake, 0.45);

    // Confetti fountains
    const palette = [0xc6ff3e, 0x33e6dc, 0xff4b63, 0xffd43b];
    for (let k = 0; k < 4; k++) {
      this.spawnBurst(this.px + (k - 1.5) * 3, 3, this.pz - 2, 22, palette[k], 14);
    }
    this.addShockwave(this.px, this.pz, 14, 0xc6ff3e, 0.6);

    if (this.wave === VICTORY_WAVE && !this.endless) {
      this.triggerVictory();
      return;
    }
    const loopCleared = this.endless && localWaveForWave(this.wave) === 20;
    if (loopCleared) this.completeEndlessLoop();
    const loopBonus = loopCleared ? ' · цикл закрыт, +800 XP карьеры' : '';
    this.showBanner(`ВОЛНА ${this.wave} ЗАЧИЩЕНА!`, `Бонус +${bonus}${loopBonus} · Передышка и выбор апгрейда`, 'lime', 2.4);
    this.openUpgradeSelection();
  }

  /** Endless loop clear: career XP only. Campaign wins, grades, and medals stay untouched. */
  private completeEndlessLoop(): void {
    const loop = loopForWave(this.wave);
    const bonusXp = 800;
    this.awardXp(bonusXp);
    this.career.noteMax('bestLoop', loop);
    this.career.save();
    this.runUnlocks.push(`${loopReleaseName(loop)} закрыт · +${bonusXp} XP`);
  }

  private unlockRolesForCampaignVictory(): HudRoleUnlock[] {
    const unlocked: HudRoleUnlock[] = [];
    for (const id of rolesUnlockedByVictory(this.runGrade)) {
      if (!this.career.unlockRole(id)) continue;
      const spec = getRole(id);
      unlocked.push({ id: spec.id, name: spec.name, perk: spec.perk, tradeoff: spec.tradeoff });
      this.runUnlocks.push(`Роль: ${spec.name}`);
    }
    return unlocked;
  }

  private triggerVictory(): void {
    if (this._state === 'victory') return;
    this.resetIncidentRunState();
    this.clearEvolutionRuntime();
    this.clearActiveThreats();
    this.bossActive = false;
    this.bossRig.root.visible = false;
    this.score += Math.round(5000 * DIFFICULTIES[this.difficulty].scoreMul);
    if (!this.winCountedRun) {
      this.winCountedRun = true;
      this.career.bump('totalWins');
      if (!this.endless) {
        const result = this.career.recordCampaignVictory(this.runGrade);
        this.victoryGoal = buildVictoryGoal(
          result.newlyUnlocked,
          this.career.data.gradeMedals,
          this.runGrade,
          !result.medalAwarded,
        );
        this.victoryRoleUnlocks = this.unlockRolesForCampaignVictory();
      } else {
        this.victoryGoal = buildVictoryGoal(null, this.career.data.gradeMedals, this.runGrade, true);
        this.victoryRoleUnlocks = [];
      }
    }
    this.awardXp(400);
    this.saveRecords();
    this.stateTransition('victory');
    this.audio.stopMusic();
    this.audio.sfx('win');
    for (let i = 0; i < 8; i++) {
      this.spawnBurst(this.px + Math.cos(i) * 6, 4 + (i % 3), this.pz + Math.sin(i) * 6, 26, i % 2 ? 0xc6ff3e : 0xffd43b, 16);
    }
    this.emit();
  }

  private triggerGameOver(killer: keyof typeof CRASH_LINES | string): void {
    if (this._state === 'gameover') return;
    this.hp = 0;
    this.crashReason = CRASH_LINES[killer] ?? CRASH_LINES.nullbug;
    this.crashKiller = killer;
    this.resetIncidentRunState();
    this.clearEvolutionRuntime();
    this.saveRecords();
    this.stateTransition('gameover');
    this.audio.stopMusic();
    this.audio.sfx('lose');
    this.spawnBurst(this.px, 1.2, this.pz, 50, 0xff4b63, 18);
    this.addShockwave(this.px, this.pz, 10, 0xff4b63, 0.7);
    this.shake = 1.0;
    this.playerRig.root.visible = false;
    this.input.reset();
    this.emit();
  }

  private saveRecords(): void {
    const s = Math.floor(this.score);
    if (s > this.bestScore) {
      this.bestScore = s;
      this.isNewBest = true;
      writeStore('bestScore', this.bestScore);
    }
    if (this.wave > this.bestWave) {
      this.bestWave = this.wave;
      writeStore('bestWave', this.bestWave);
    }
    this.career.noteMax('maxScoreEver', s);
    this.career.noteMax('bestWaveEver', this.wave);
    this.career.noteMax('bestLoop', loopForWave(this.wave));
    this.career.save();
    this.checkCareerMerits();
  }

  private careerDamageMultiplier(): number {
    return this.careerDamageMul;
  }

  private awardXp(amount: number): void {
    const beforeLvl = this.career.levelInfo().level;
    this.career.addXp(amount);
    this.runXpEarned += Math.round(amount);
    const after = this.career.levelInfo();
    this.careerDamageMul = 1 + after.damageBonusPct / 100;
    if (after.level > beforeLvl && this._state === 'playing') {
      this.addLabel(this.px, 5.6, this.pz, `КАРЬЕРА: ${after.rank.toUpperCase()} УР.${after.level} (+2% УРОН)`, '#ffd43b', 17);
      this.spawnBurst(this.px, 2.2, this.pz, 18, 0xffd43b, 11);
      this.audio.sfx('coffee');
    }
    this.checkCareerMerits();
  }

  private checkCareerMerits(): void {
    const inRun = this._state === 'playing' || this._state === 'upgrade';
    const res = this.career.checkMerits();
    for (const m of res.unlockedMerits) {
      if (inRun) this.runUnlocks.push(`Медаль «${m.title}» +${m.rewardXp} XP`);
    }
    for (const wid of res.newWeapons) {
      const spec = getWeaponSpec(wid);
      if (inRun) {
        this.runUnlocks.push(`Оружие: ${spec.name}`);
        this.career.equip(wid);
        this.syncGunAccent();
        this.spawnBurst(this.px, 2.0, this.pz, 34, 0xffd43b, 14);
        this.addShockwave(this.px, this.pz, 8, 0xffd43b, 0.5);
        this.audio.sfx('wave');
        this.pendingBanners.push({
          title: `ОРУЖИЕ ОТКРЫТО: ${spec.shortName.toUpperCase()}!`,
          sub: `${spec.meritLabel} · Уже в руках! Переключение: ${this.isTouchDevice() ? 'кнопка смены оружия' : 'клавиши 1–5'}`,
          tone: 'lime',
        });
      }
    }
    this.careerDamageMul = 1 + this.career.levelInfo().damageBonusPct / 100;
  }

  debugCheckMerits(): void {
    this.checkCareerMerits();
    this.emit();
  }

  debugSpawnThreats(kind: number, count: number): void {
    if (this._state !== 'playing') this.startRun();
    for (let i = 0; i < count; i++) {
      const a = (i / Math.max(1, count)) * Math.PI * 2;
      const r = 12 + (i % 3) * 1.8;
      this.spawnEnemy(kind, Math.sin(a) * r, Math.cos(a) * r, false);
    }
    this.emit();
  }

  debugSpawnVentNear(): void {
    this.spawnThermalVent(this.px + 5.5, this.pz);
  }

  private announceNewThreat(key: string, title: string, sub: string, tone: 'coral' | 'cyan' | 'lime' = 'coral'): void {
    if (!this.career.markThreatSeen(key)) return;
    this.career.save();
    this.pendingBanners.push({ title, sub, tone });
  }

  // ───────────────────────── Pools & spawning ─────────────────────────

  private spawnEnemy(kind: number, x: number, z: number, isMini: boolean, forceChampion = false): Enemy | null {
    if (this.enemies.length >= MAX_ENEMIES) return null;
    const e = this.enemyPool.pop();
    if (!e) return null;
    const diff = DIFFICULTIES[this.difficulty];
    const hpScale = (1 + (this.wave - 1) * 0.21) * diff.hpMul * this.loopHpMultiplier() * (this.activeGateEffect === 'urgentPatch' ? URGENT_PATCH_HP_MUL : 1);
    const baseHps = [28, 24, 74, 36, 96, 54, 58];
    const baseSpds = [5.3, 4.8, 3.2, 4.2, 3.7, 4.0, 3.5];
    const baseDmgs = [12, 18, 20, 12, 20, 14, 8];
    const radii = [1.0, 0.95, 1.45, 1.0, 1.45, 1.05, 1.2];
    const scores = [20, 20, 45, 30, 65, 60, 55];
    const placed = this.relocateFromCovers(x, z, (radii[kind] ?? 1) * (isMini ? 0.65 : 1));
    e.kind = kind;
    e.x = placed.x;
    e.z = placed.z;
    e.prevX = placed.x;
    e.prevZ = placed.z;
    e.vx = isMini ? (this.rand() - 0.5) * 10 : 0;
    e.vz = isMini ? (this.rand() - 0.5) * 10 : 0;
    e.lx = 0;
    e.lz = 1;
    e.isMini = isMini;
    e.champion = forceChampion || (this._state === 'playing' && !isMini && kind !== K_BOMB && this.wave >= 4 && this.rand() < Math.min(0.24, 0.07 + (this.wave - 4) * 0.018));
    e.scale = isMini ? 0.62 : kind === K_MERGE ? 1.08 : 1;
    if (e.champion) e.scale *= 1.28;
    e.maxHp = (baseHps[kind] ?? 30) * hpScale * (isMini ? 0.42 : 1) * (e.champion ? 2.45 : 1);
    e.hp = e.maxHp;
    e.radius = (radii[kind] ?? 1) * (isMini ? 0.65 : 1) * (e.champion ? 1.2 : 1);
    e.speed = ((baseSpds[kind] ?? 4) + this.wave * 0.11) * diff.speedMul * (isMini ? 1.38 : 1);
    e.damage = (baseDmgs[kind] ?? 12) * diff.dmgMul * this.loopDamageMultiplier() * (isMini ? 0.7 : 1) * (e.champion ? 1.2 : 1);
    e.angle = Math.atan2(this.px - x, this.pz - z);
    e.prevAngle = e.angle;
    e.state = this._state === 'title' ? 99 : 0;
    e.timer = kind === K_ROOTKIT ? 3.6 + this.rand() * 2.2 : kind === K_RUNNER ? 1.0 + this.rand() * 1.5 : 0;
    e.shootCd = 1.2 + this.rand() * 1.2;
    e.freezeTimer = 0;
    e.hitFlash = 0;
    e.touchCd = 0;
    e.orbCd = 0;
    e.blockCd = 0;
    e.lastBulletUid = 0;
    e.dashStamp = 0;
    e.debugAnchorX = null;
    e.debugAnchorZ = null;
    e.score = Math.round((scores[kind] ?? 20) * (isMini ? 0.4 : 1) * (e.champion ? 3 : 1));
    e.seed = this.rand() * 100;
    e.alive = true;
    this.enemies.push(e);
    return e;
  }

  private releaseEnemyAt(i: number): void {
    const e = this.enemies[i];
    if (!e || !e.alive) return;
    e.alive = false;
    e.debugAnchorX = null;
    e.debugAnchorZ = null;
    const last = this.enemies.pop()!;
    if (i < this.enemies.length) this.enemies[i] = last;
    this.enemyPool.push(e);
  }

  private queuePortal(kind: number, x: number, z: number, duration = 0.95): void {
    for (const p of this.portals) {
      if (!p.active) {
        p.active = true;
        p.x = x;
        p.z = z;
        p.kind = kind;
        p.duration = duration;
        p.timer = duration;
        return;
      }
    }
  }

  private pendingPortalCount(): number {
    let n = 0;
    for (const p of this.portals) if (p.active) n++;
    return n;
  }

  private pickEnemyKind(): number {
    const w = this.wave;
    const r = this.rand();
    if (w <= 1) return K_NULL;
    if (w === 2) return r < 0.72 ? K_NULL : K_RUNNER;
    if (w === 3) return r < 0.52 ? K_NULL : r < 0.78 ? K_RUNNER : K_MERGE;
    if (w === 4) return r < 0.3 ? K_NULL : r < 0.48 ? K_RUNNER : r < 0.62 ? K_MERGE : r < 0.79 ? K_DRONE : K_SHIELD;
    if (w % 5 === 0) {
      // Boss minions stay readable around the boss
      return r < 0.4 ? K_NULL : r < 0.62 ? K_RUNNER : r < 0.8 ? K_DRONE : K_SHIELD;
    }
    if (w === 6) return r < 0.26 ? K_NULL : r < 0.42 ? K_RUNNER : r < 0.56 ? K_MERGE : r < 0.72 ? K_DRONE : r < 0.86 ? K_SHIELD : K_ROOTKIT;
    // Wave 7+ full ecosystem with fork-bombs
    if (r < 0.23) return K_NULL;
    if (r < 0.39) return K_RUNNER;
    if (r < 0.52) return K_MERGE;
    if (r < 0.65) return K_DRONE;
    if (r < 0.77) return K_SHIELD;
    if (r < 0.88) return K_ROOTKIT;
    return K_BOMB;
  }

  private spawnAroundEdge(kind: number, minPlayerDist = 11): void {
    if (this._state === 'playing') {
      if (kind === K_SHIELD) this.announceNewThreat('k4', 'НОВАЯ УГРОЗА: ЩИТОНОСЕЦ', 'Щит спереди держит 68% урона — обходи сбоку, кидай бомбы или игнорируй щит Root-лучом');
      else if (kind === K_ROOTKIT) this.announceNewThreat('k5', 'НОВАЯ УГРОЗА: РУТКИТ', 'Телепортируется на фиолетовый круг и стреляет веером — не стой на его точке приземления');
      else if (kind === K_BOMB) this.announceNewThreat('k6', 'НОВАЯ УГРОЗА: ФОРК-БОМБА', 'Сбей до таймера — тогда взрыв убьёт только багов! Иначе уйди из красного круга');
    }
    // Server floor teleport pads materialize around the player so action enters the camera fast,
    // while always respecting a safe minimum spawn distance (never on top of the bot).
    for (let attempt = 0; attempt < 10; attempt++) {
      const a = this.rand() * Math.PI * 2;
      const d = 13.5 + this.rand() * 5.5;
      let x = this.px + Math.sin(a) * d;
      let z = this.pz + Math.cos(a) * d;
      const r = Math.hypot(x, z);
      if (r > ARENA_RADIUS - 1.2) {
        x = (x / r) * (ARENA_RADIUS - 1.2);
        z = (z / r) * (ARENA_RADIUS - 1.2);
      }
      if (Math.hypot(x - this.px, z - this.pz) >= minPlayerDist && !this.coverBlocked(x, z, 0.4)) {
        this.queuePortal(kind, x, z);
        return;
      }
    }
    const ang = Math.atan2(this.px, this.pz) + Math.PI;
    this.queuePortal(kind, Math.sin(ang) * 19, Math.cos(ang) * 19);
  }

  private bossNameForWave(wave: number): string {
    return bossNameForWave(wave);
  }

  private currentLoop(): number {
    return loopForWave(this.wave);
  }

  private loopHpMultiplier(): number {
    return loopHpMul(this.currentLoop());
  }

  private loopDamageMultiplier(): number {
    return loopDamageMul(this.currentLoop());
  }

  private loopSpawnMultiplier(): number {
    return loopSpawnIntervalMul(this.currentLoop());
  }

  private enemyShotDamage(base: number): number {
    return base * DIFFICULTIES[this.difficulty].dmgMul * this.loopDamageMultiplier();
  }

  private allocPlayerVolleyId(): number {
    return this.nextVolleyId++;
  }

  private resetBossAntiOneshot(): void {
    this.bossVolleyHits.clear();
    this.bossDpsSamples.length = 0;
    this.nextVolleyId = 1;
  }

  private resetBossEncounter(): void {
    this.bossIntroTimer = 0;
    this.bossPhase = 1;
    this.bossPhaseShiftTimer = 0;
    this.bossChargesLeft = 0;
    this.bossKnockTimer = 0;
    this.bossKnockX = 0;
    this.bossKnockZ = 0;
    this.bossHpFlash = 0;
    this.bossLine = null;
    this.bossLineTimer = 0;
    this.bossFinisherTimer = 0;
    this.camPunch = 0;
    this.resetBossAntiOneshot();
  }

  private bossInvulnLabel(): string | null {
    if (!this.bossActive || this.bossFinisherTimer > 0) return null;
    if (this.bossIntroTimer > 0) return 'ВЫХОДИТ';
    if (this.bossPhaseShiftTimer > 0) return 'СМЕНА ФАЗЫ';
    return null;
  }

  private bossFinisherActive(): boolean {
    return this.bossFinisherTimer > 0;
  }

  private punchBossCamera(shake: number): void {
    this.shake = Math.max(this.shake, shake);
    this.camPunch = Math.max(this.camPunch, BOSS_CAM_PUNCH_SEC);
  }

  private bossIntroActive(): boolean {
    return this.bossActive && this.bossIntroTimer > 0;
  }

  private bossIsInvulnerable(): boolean {
    return this.bossActive && (this.bossIntroTimer > 0 || this.bossPhaseShiftTimer > 0);
  }

  private bossAttackPause(): number {
    const base = Math.max(1.15, 2.15 - this.wave * 0.03);
    let pause = base;
    if (this.bossPhase >= 3) pause = base * BOSS_PHASE3_PAUSE_MUL;
    else if (this.bossPhase === 2) pause = base * BOSS_PHASE2_PAUSE_MUL;
    return this.gradeBossCd(pause);
  }

  private interruptBossAttack(): void {
    this.bossState = 'idle';
    this.bossTimer = 0;
    this.bossChargesLeft = 0;
  }

  private knockbackPlayerFromBoss(): void {
    const dx = this.px - this.bossX;
    const dz = this.pz - this.bossZ;
    const dist = Math.hypot(dx, dz);
    if (dist > BOSS_PHASE_KNOCKBACK_RADIUS) return;
    if (dist > 1e-4) {
      this.bossKnockX = dx / dist;
      this.bossKnockZ = dz / dist;
    } else {
      this.bossKnockX = Math.sin(this.bossAngle + Math.PI);
      this.bossKnockZ = Math.cos(this.bossAngle + Math.PI);
    }
    this.bossKnockTimer = BOSS_PHASE_KNOCKBACK_SEC;
  }

  private beginBossPhaseShift(nextPhase: number): void {
    this.bossPhase = nextPhase;
    this.bossPhaseShiftTimer = BOSS_PHASE_SHIFT_SEC;
    this.interruptBossAttack();
    this.knockbackPlayerFromBoss();
    this.addShockwave(this.bossX, this.bossZ, 9, 0xff4b63, 0.4);
    this.punchBossCamera(0.72);
    this.bossHpFlash = BOSS_HP_FLASH_SEC;
    this.bossLine = nextPhase >= 3 ? BOSS_PHASE3_LINE : BOSS_PHASE2_LINE;
    this.bossLineTimer = BOSS_PHASE_LINE_SEC;
    this.audio.sfx('bossPhase');
  }

  private applyBossPhaseThresholds(): boolean {
    if (!this.bossActive || this.bossIntroTimer > 0 || this.bossPhaseShiftTimer > 0) return false;
    if (this.bossPhase === 1 && this.bossHp <= this.bossMaxHp * BOSS_PHASE2_HP_RATIO) {
      this.bossHp = this.bossMaxHp * BOSS_PHASE2_HP_RATIO;
      this.beginBossPhaseShift(2);
      return true;
    }
    if (this.bossPhase === 2 && this.bossHp <= this.bossMaxHp * BOSS_PHASE3_HP_RATIO) {
      this.bossHp = this.bossMaxHp * BOSS_PHASE3_HP_RATIO;
      this.beginBossPhaseShift(3);
      return true;
    }
    return false;
  }

  private fireBossRing(angleOffset: number, includeAimedFan: boolean): void {
    const count = 16 + Math.min(12, this.wave);
    const off = this.ambientTime + angleOffset;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + off;
      const sp = 9.5 + this.wave * 0.12;
      this.spawnEnemyBullet(this.bossX, this.bossZ, Math.sin(a) * sp, Math.cos(a) * sp, this.enemyShotDamage(12), true);
    }
    if (includeAimedFan) this.fireBossAimedFan();
    this.audio.sfx('shoot');
  }

  private fireBossAimedFan(): void {
    const dxp = this.px - this.bossX;
    const dzp = this.pz - this.bossZ;
    const aimA = Math.atan2(dxp, dzp);
    for (let f = -2; f <= 2; f++) {
      const a = aimA + f * 0.16;
      this.spawnEnemyBullet(this.bossX, this.bossZ, Math.sin(a) * 14, Math.cos(a) * 14, this.enemyShotDamage(14), true);
    }
  }

  private maybeFireSev2Phase3Fan(): void {
    if (this.runGrade === 'sev2' && this.bossPhase >= 3) this.fireBossAimedFan();
  }

  private pruneBossDpsWindow(): void {
    const cutoff = this.runTime - BOSS_DPS_WINDOW_SEC;
    let drop = 0;
    while (drop < this.bossDpsSamples.length && this.bossDpsSamples[drop].t <= cutoff) drop++;
    if (drop > 0) this.bossDpsSamples.splice(0, drop);
  }

  private bossDpsWindowSum(): number {
    this.pruneBossDpsWindow();
    let sum = 0;
    for (const sample of this.bossDpsSamples) sum += sample.amount;
    return sum;
  }

  private bossVolleyHitMul(hitIndex: number): number {
    if (hitIndex <= 1) return BOSS_VOLLEY_HIT_MUL[0];
    if (hitIndex === 2) return BOSS_VOLLEY_HIT_MUL[1];
    if (hitIndex === 3) return BOSS_VOLLEY_HIT_MUL[2];
    return BOSS_VOLLEY_HIT_MUL[3];
  }

  private resolveBossDamage(originalDamage: number, volleyId: number): BossDamageCalc {
    const original = Math.max(0, originalDamage);
    let damage = original;
    let volleyHitIndex = 0;
    let diminishingMul = 1;
    let volleyCapTriggered = false;
    let dpsLimitTriggered = false;

    if (original > 0 && volleyId > 0) {
      let volley = this.bossVolleyHits.get(volleyId);
      if (!volley) {
        volley = { hits: 0, damage: 0 };
        this.bossVolleyHits.set(volleyId, volley);
      }
      volley.hits += 1;
      volleyHitIndex = volley.hits;
      diminishingMul = this.bossVolleyHitMul(volleyHitIndex);
      damage = original * diminishingMul;

      const cap = this.bossMaxHp * BOSS_VOLLEY_CAP_RATIO;
      const remaining = Math.max(0, cap - volley.damage);
      if (damage > remaining) {
        damage = remaining;
        volleyCapTriggered = true;
      }
    }

    if (original > 0) {
      const windowSum = this.bossDpsWindowSum();
      const threshold = this.bossMaxHp * BOSS_DPS_PER_SEC_RATIO * BOSS_DPS_WINDOW_SEC;
      if (windowSum + damage > threshold) {
        const room = Math.max(0, threshold - windowSum);
        const overflow = damage - room;
        damage = room + overflow * BOSS_DPS_OVERFLOW_MUL;
        dpsLimitTriggered = true;
      }
      const floor = original * BOSS_DAMAGE_FLOOR_RATIO;
      if (damage < floor) damage = floor;
    } else {
      damage = 0;
    }

    if (volleyId > 0) {
      const volley = this.bossVolleyHits.get(volleyId);
      if (volley) volley.damage += damage;
    }

    return {
      originalDamage: original,
      volleyId,
      volleyHitIndex,
      diminishingMul,
      volleyCapTriggered,
      dpsLimitTriggered,
      finalDamage: damage,
    };
  }

  private spawnBoss(ox?: number, oz?: number): void {
    const diff = DIFFICULTIES[this.difficulty];
    this.bossActive = true;
    this.bossSpawned = true;
    this.bossName = this.bossNameForWave(this.wave);
    this.resetBossEncounter();
    this.bossMaxHp = (720 + this.wave * 210) * diff.hpMul * this.loopHpMultiplier();
    if (this.activeGateEffect === 'urgentPatch') this.bossMaxHp *= URGENT_PATCH_HP_MUL;
    if (this.takenDeals.has('prodCredit') && this.wave === this.prodCreditPaybackAt) {
      this.bossMaxHp *= PROD_CREDIT_BOSS_HP_MUL;
    }
    this.bossHp = this.bossMaxHp;
    if (ox !== undefined && oz !== undefined) {
      const placed = this.relocateFromCovers(ox, oz, BOSS_COVER_RADIUS);
      this.bossX = placed.x;
      this.bossZ = placed.z;
    } else {
      const a = Math.atan2(this.px, this.pz) + Math.PI;
      const placed = this.relocateFromCovers(Math.sin(a) * 16, Math.cos(a) * 16, BOSS_COVER_RADIUS);
      this.bossX = placed.x;
      this.bossZ = placed.z;
    }
    this.prevBossX = this.bossX;
    this.prevBossZ = this.bossZ;
    this.bossState = 'idle';
    this.bossCd = this.gradeBossCd(BOSS_FIRST_ATTACK_CD);
    this.bossAttackIdx = 0;
    this.bossIntroTimer = BOSS_INTRO_SEC;
    this.bossPhase = 1;
    this.bossPhaseShiftTimer = 0;
    this.bossChargesLeft = 0;
    this.bossAngle = Math.atan2(this.px - this.bossX, this.pz - this.bossZ);
    this.prevBossAngle = this.bossAngle;
    this.bossHitFlash = 0;
    this.bossFreeze = 0;
    this.bossRig.root.visible = true;
    this.bossRig.root.position.set(this.bossX, 0, this.bossZ);
    this.punchBossCamera(0.9);
    this.audio.sfx('bossIntro');
    this.audio.setIntensity(0.95, true);
    this.showBanner(
      `ВНИМАНИЕ: ${this.bossName.toUpperCase()}`,
      'Читай телеграфы · Рывок сквозь линию удара · Хотфикс чистит снаряды',
      'coral',
      BOSS_INTRO_BANNER_SEC,
    );
  }

  private damageBoss(amount: number, hitX: number, hitZ: number, volleyId = 0): void {
    if (!this.bossActive || this.bossFinisherTimer > 0) return;
    if (this.bossIsInvulnerable()) {
      this.lastBossDamageCalc = {
        originalDamage: Math.max(0, amount),
        volleyId,
        volleyHitIndex: 0,
        diminishingMul: 1,
        volleyCapTriggered: false,
        dpsLimitTriggered: false,
        finalDamage: 0,
      };
      return;
    }
    const calc = this.resolveBossDamage(amount, volleyId);
    this.lastBossDamageCalc = calc;
    if (calc.finalDamage > 0) this.bossDpsSamples.push({ t: this.runTime, amount: calc.finalDamage });
    this.bossHp -= calc.finalDamage;
    this.bossHitFlash = 0.1;
    this.spawnBurst(hitX, 2.2, hitZ, 3, 0xc6ff3e, 6);
    if (this.applyBossPhaseThresholds()) return;
    if (this.bossHp <= 0 && this.bossPhase >= 3) {
      this.beginBossFinisher();
    }
  }

  private beginBossFinisher(): void {
    if (this.bossFinisherTimer > 0) return;
    this.bossHp = 0;
    this.bossFinisherTimer = BOSS_FINISHER_SEC;
    this.bossRig.root.visible = false;
    this.bossIntroTimer = 0;
    this.bossPhaseShiftTimer = 0;
    this.bossLine = null;
    this.bossLineTimer = 0;
    this.killsTotal++;
    this.career.bump('bossesKilled');
    this.awardXp(140);
    const points = Math.round(1200 * DIFFICULTIES[this.difficulty].scoreMul);
    this.score += points;
    this.addLabel(this.bossX, 5.5, this.bossZ, `+${points} ЛЕГАСИ ЗАЧИЩЕН!`, '#c6ff3e', 24);
    this.spawnBurst(this.bossX, 2.5, this.bossZ, 80, 0xff4b63, 22);
    this.spawnBurst(this.bossX, 2.5, this.bossZ, 50, 0xffd43b, 18);
    this.addShockwave(this.bossX, this.bossZ, 18, 0xff4b63, 0.7);
    for (let i = 0; i < 4; i++) {
      this.spawnPickup(1, this.bossX + Math.cos(i * 1.57) * 3, this.bossZ + Math.sin(i * 1.57) * 3, 0);
    }
    for (let i = 0; i < 18; i++) {
      this.spawnPickup(0, this.bossX + (this.rand() - 0.5) * 8, this.bossZ + (this.rand() - 0.5) * 8, 20);
    }
    this.audio.sfx('bossDefeat');
    this.punchBossCamera(1.2);
    this.hitStop = Math.max(this.hitStop, 0.18);
    this.showBanner('БОСС ПОВЕРЖЕН', `${this.bossName} · волна зачищена`, 'lime', BOSS_FINISHER_SEC);
  }

  private completeBossFinisher(): void {
    if (this._state !== 'playing') return;
    this.bossFinisherTimer = 0;
    this.bossActive = false;
    this.bossRig.root.visible = false;
    this.resetBossEncounter();
    this.killsInWave = this.waveQuota;
    this.onWaveCleared();
  }

  private spawnBullet(x: number, z: number, angle: number, speed: number, damage: number, isRocket: boolean, fromDrone: boolean, style = 0, pierce = 0, splash = 0, ignoreShield = false, lifeOverride = 0, volleyId = 0): Bullet | null {
    if (this.bullets.length >= MAX_BULLETS) return null;
    const b = this.bulletPool.pop();
    if (!b) return null;
    b.x = x;
    b.z = z;
    b.prevX = x;
    b.prevZ = z;
    b.vx = Math.sin(angle) * speed;
    b.vz = Math.cos(angle) * speed;
    b.life = lifeOverride > 0 ? lifeOverride : isRocket ? 1.8 : 1.35;
    b.damage = damage;
    b.radius = isRocket ? 0.85 : style === 3 ? 0.8 : 0.5;
    b.uid = this.bulletUidSeq++;
    b.pierce = pierce;
    b.splash = splash;
    b.ignoreShield = ignoreShield;
    b.style = style;
    b.isRocket = isRocket;
    b.fromDrone = fromDrone;
    b.spin = this.rand() * 6;
    b.volleyId = fromDrone ? 0 : volleyId;
    b.volleyIndex = 0;
    b.canBranch = false;
    b.branchedMask = 0;
    b.isBranch = false;
    b.alive = true;
    this.bullets.push(b);
    return b;
  }

  private releaseBulletAt(i: number): void {
    const b = this.bullets[i];
    if (!b || !b.alive) return;
    this.onPlasmaBulletEnded(b);
    b.alive = false;
    const last = this.bullets.pop()!;
    if (i < this.bullets.length) this.bullets[i] = last;
    this.bulletPool.push(b);
  }

  private removeBullet(b: Bullet, hintIndex: number): void {
    if (!b.alive) return;
    const idx = this.bullets[hintIndex] === b ? hintIndex : this.bullets.indexOf(b);
    if (idx >= 0) this.releaseBulletAt(idx);
  }

  private spawnEnemyBullet(x: number, z: number, vx: number, vz: number, damage: number, fromBoss = false): void {
    if (this.eBullets.length >= MAX_ENEMY_BULLETS) return;
    const b = this.eBulletPool.pop();
    if (!b) return;
    b.x = x;
    b.z = z;
    b.prevX = x;
    b.prevZ = z;
    b.vx = vx;
    b.vz = vz;
    b.life = 5.5;
    b.damage = damage;
    b.fromBoss = fromBoss;
    b.alive = true;
    this.eBullets.push(b);
  }

  private releaseEnemyBulletAt(i: number): void {
    const b = this.eBullets[i];
    if (!b || !b.alive) return;
    b.alive = false;
    const last = this.eBullets.pop()!;
    if (i < this.eBullets.length) this.eBullets[i] = last;
    this.eBulletPool.push(b);
  }

  private spawnPickup(kind: number, x: number, z: number, value: number, doubled = false): void {
    if (kind === 0 && this.pickups.length >= MAX_PICKUPS) return;
    const p = this.pickupPool.pop();
    if (!p) return;
    p.kind = kind;
    const a = this.rand() * Math.PI * 2;
    p.x = x;
    p.z = z;
    p.prevX = x;
    p.prevZ = z;
    p.vx = Math.sin(a) * 4;
    p.vz = Math.cos(a) * 4;
    p.life = kind === 1 ? 24 : 15;
    p.value = value;
    p.alive = true;
    this.pickups.push(p);
    if (!doubled && kind === 0 && this.takenDeals.has('fridayEvening')) {
      for (let extra = 1; extra < FRIDAY_EVENING_SHARD_MUL; extra++) {
        this.spawnPickup(0, x, z, value, true);
      }
    }
  }

  private releasePickupAt(i: number): void {
    const p = this.pickups[i];
    if (!p || !p.alive) return;
    p.alive = false;
    const last = this.pickups.pop()!;
    if (i < this.pickups.length) this.pickups[i] = last;
    this.pickupPool.push(p);
  }

  private spawnBurst(x: number, y: number, z: number, count: number, color: number, power: number): void {
    const cap = this.quality === 'high' ? MAX_PARTICLES : Math.floor(MAX_PARTICLES * 0.5);
    const c = this.tmpColor.setHex(color);
    const cr = c.r;
    const cg = c.g;
    const cb = c.b;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= cap) break;
      const p = this.particlePool.pop();
      if (!p) break;
      const a = this.rand() * Math.PI * 2;
      const sp = (0.3 + this.rand() * 0.7) * power;
      p.x = x;
      p.y = y + (this.rand() - 0.5) * 0.5;
      p.z = z;
      p.prevX = p.x;
      p.prevY = p.y;
      p.prevZ = p.z;
      p.vx = Math.cos(a) * sp;
      p.vz = Math.sin(a) * sp;
      p.vy = 3 + this.rand() * power * 0.75;
      p.maxLife = 0.45 + this.rand() * 0.45;
      p.life = p.maxLife;
      p.size = 0.7 + this.rand() * 0.9;
      p.r = cr;
      p.g = cg;
      p.b = cb;
      p.alive = true;
      this.particles.push(p);
    }
  }

  private releaseParticleAt(i: number): void {
    const p = this.particles[i];
    if (!p || !p.alive) return;
    p.alive = false;
    const last = this.particles.pop()!;
    if (i < this.particles.length) this.particles[i] = last;
    this.particlePool.push(p);
  }

  private addShockwave(x: number, z: number, maxR: number, color: number, duration: number): void {
    for (const r of this.shockRings) {
      if (!r.active) {
        r.active = true;
        r.t = 0;
        r.duration = duration;
        r.maxR = maxR;
        r.mesh.visible = true;
        r.mesh.position.set(x, 0.1, z);
        r.mesh.material.color.setHex(color);
        r.mesh.material.opacity = 0.9;
        r.mesh.scale.setScalar(0.3);
        return;
      }
    }
  }

  private addLabel(x: number, y: number, z: number, text: string, color: string, size = 17): void {
    const l = this.labels[this.nextLabel];
    this.nextLabel = (this.nextLabel + 1) % this.labels.length;
    l.active = true;
    l.x = x;
    l.y = y;
    l.z = z;
    l.text = text;
    l.color = color;
    l.maxLife = 0.95;
    l.life = l.maxLife;
    l.size = size;
  }

  // ───────────────────────── Combat actions ─────────────────────────

  private tryDash(): void {
    if (this.dashTimer > 0) return;
    if (this.dashCharges <= 0) {
      if (this.dashCooldown > 0) return;
      this.dashCharges = this.dashMaxCharges();
    }
    if (this.dashCharges <= 0) return;
    this.dashCharges--;
    if (this.dashCharges <= 0) this.dashCooldown = this.dashMaxCooldown();
    this.dashTimer = 0.19;
    this.dashCounter++;
    this.invuln = Math.max(this.invuln, 0.34);
    // Direction from movement input, fallback to aim direction
    let dx = this.input.moveX;
    let dz = -this.input.moveZ;
    const len = Math.hypot(dx, dz);
    if (len > 0.15) {
      dx /= len;
      dz /= len;
    } else {
      dx = Math.sin(this.aimAngle);
      dz = Math.cos(this.aimAngle);
    }
    this.dashDirX = dx;
    this.dashDirZ = dz;
    this.career.bump('dashesUsed');
    this.audio.sfx('dash');
    this.spawnBurst(this.px, 0.8, this.pz, 12, 0x33e6dc, 8);
    this.emitSoon();
  }

  private tryHotfix(): void {
    if (this.hotfix < 100) {
      if (this._state === 'playing') this.addLabel(this.px, 3.8, this.pz, `КОФЕЙНА ЕЩЁ НЕ ГОТОВА: ${Math.floor(this.hotfix)}%`, '#ffa928', 14);
      return;
    }
    this.hotfix = 0;
    this.career.bump('hotfixesUsed');
    this.awardXp(8);
    this.hitStop = 0.1;
    this.shake = Math.max(this.shake, 0.95);
    this.invuln = Math.max(this.invuln, 0.8);
    this.audio.sfx('hotfix');
    this.addShockwave(this.px, this.pz, 15, 0xc6ff3e, 0.55);
    this.addShockwave(this.px, this.pz, 11, 0x33e6dc, 0.42);
    this.spawnBurst(this.px, 1.5, this.pz, 60, 0xc6ff3e, 20);
    this.addLabel(this.px, 4.2, this.pz, 'ХОТФИКС В ПРОД! СИСТЕМА СТАБИЛЬНА', '#c6ff3e', 22);
    const dmg = 95 + this.wave * 7;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (this._state !== 'playing') break;
      const e = this.enemies[i];
      if (e && Math.hypot(e.x - this.px, e.z - this.pz) <= 14) {
        e.freezeTimer = Math.max(e.freezeTimer, 1.8);
        this.damageEnemyAt(i, dmg, 12);
      }
    }
    if (this._state === 'playing' && this.bossActive && Math.hypot(this.bossX - this.px, this.bossZ - this.pz) <= 15) {
      this.bossFreeze = Math.max(this.bossFreeze, 1.1);
      this.damageBoss(dmg * 1.7, this.bossX, this.bossZ);
    }
    if (this._state === 'playing' && this.pipelineNodeActive() && Math.hypot(this.incidentSpawnX - this.px, this.incidentSpawnZ - this.pz) <= 14) {
      this.damagePipelineNode(dmg * 1.15, this.incidentSpawnX, this.incidentSpawnZ);
    }
    // Convert enemy bullets into score shards!
    for (let i = this.eBullets.length - 1; i >= 0; i--) {
      const b = this.eBullets[i];
      this.spawnBurst(b.x, 1.1, b.z, 2, 0xc6ff3e, 5);
      if (i % 4 === 0) this.spawnPickup(0, b.x, b.z, 10);
      this.releaseEnemyBulletAt(i);
    }
    this.emit();
  }

  private damageEnemyAt(i: number, amount: number, knockback: number, freezeAllowed = true, srcX?: number, srcZ?: number, ignoreShield = false, forceFreeze = false, applyRoleDamage = true): void {
    const e = this.enemies[i];
    if (!e || !e.alive) return;
    if (applyRoleDamage) amount *= this.roleEnemyDamageMul(e.champion);
    if (e.kind === K_SHIELD && !ignoreShield && e.freezeTimer <= 0) {
      const fx = Math.sin(e.angle);
      const fz = Math.cos(e.angle);
      const sx = (srcX ?? this.px) - e.x;
      const sz = (srcZ ?? this.pz) - e.z;
      const sl = Math.hypot(sx, sz) || 1;
      if ((sx / sl) * fx + (sz / sl) * fz > 0.42) {
        amount *= 0.32;
        knockback *= 0.25;
        this.spawnBurst(e.x + fx * 1.5, 1.3, e.z + fz * 1.5, 3, 0x67e8f9, 5);
        if (e.blockCd <= 0) {
          e.blockCd = 0.6;
          this.addLabel(e.x, 3.1, e.z, 'ЩИТ -68%', '#67e8f9', 12);
        }
      }
    }
    e.hp -= amount;
    e.hitFlash = 0.09;
    const angle = Math.atan2(e.x - (srcX ?? this.px), e.z - (srcZ ?? this.pz));
    e.vx += Math.sin(angle) * knockback;
    e.vz += Math.cos(angle) * knockback;
    if (freezeAllowed && e.kind !== K_MERGE) {
      if (forceFreeze) {
        e.freezeTimer = Math.max(e.freezeTimer, STATIC_ANALYZER_FREEZE_DURATION);
        this.audio.sfx('freeze');
        this.spawnBurst(e.x, 1.2, e.z, 5, 0x8ef4ff, 6);
      } else {
        const freezeLvl = this.upgrades.freeze ?? 0;
        if (freezeLvl > 0 && this.rand() < 0.14 * freezeLvl) {
          e.freezeTimer = Math.max(e.freezeTimer, 2.0);
          this.audio.sfx('freeze');
          this.spawnBurst(e.x, 1.2, e.z, 5, 0x8ef4ff, 6);
        }
      }
    }
    if (e.hp <= 0) this.killEnemyAt(i);
  }

  private killEnemyAt(i: number): void {
    const e = this.enemies[i];
    const ex = e.x;
    const ez = e.z;
    const kind = e.kind;
    const isMini = e.isMini;
    const wasChampion = e.champion;
    const scoreBase = e.score;

    this.killsTotal++;
    this.killsInWave++;
    this.career.bump('totalKills');
    this.combo++;
    this.comboTimer = 3.6;
    this.career.noteMax('bestCombo', this.combo);
    const baseXp = kind === K_MERGE ? 7 : kind === K_DRONE ? 5 : kind === K_SHIELD ? 9 : kind === K_ROOTKIT ? 8 : kind === K_BOMB ? 6 : 4;
    this.awardXp((isMini ? 1 : baseXp) + (wasChampion ? 14 : 0));
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    const mult = this.comboMult();
    const pts = Math.round(scoreBase * mult * DIFFICULTIES[this.difficulty].scoreMul);
    this.score += pts;
    this.hotfix = Math.min(100, this.hotfix + (kind === K_MERGE ? 8 : 3.6));

    if (this.combo > 0 && this.combo % 16 === 0 && this.shoutCooldown <= 0) {
      const shouts = ['КОММИТ УДАЧНЫЙ!', 'БАГИ В ПАНИКЕ!', 'АВТОТЕСТЫ ЗЕЛЁНЫЕ!', 'ПРОД ДЕРЖИТСЯ!', 'СИНЬОРИТЕТ РАСТЁТ!'];
      this.shoutCooldown = 3.5;
      this.addLabel(this.px, 5.0, this.pz, shouts[Math.floor(this.combo / 16) % shouts.length], '#33e6dc', 21);
    }

    // Drops
    const dropCount = wasChampion ? 5 : kind === K_MERGE && !isMini ? 3 : kind === K_SHIELD ? 2 : 1;
    for (let k = 0; k < dropCount; k++) this.spawnPickup(0, ex, ez, 8);
    if (wasChampion || (kind === K_MERGE && !isMini && this.rand() < 0.45) || this.rand() < 0.035) {
      this.spawnPickup(1, ex, ez, 0);
    }

    this.spawnBurst(ex, 1.1, ez, kind === K_MERGE ? 22 : 12, kind === K_RUNNER ? 0xffa928 : kind === K_DRONE ? 0x33e6dc : 0xff4b63, 10);
    if (kind === K_MERGE && !isMini) this.audio.sfx('kill');
    else this.audio.sfx('kill');

    // Merge conflict splits into mini nullbugs
    const spawnMinis = kind === K_MERGE && !isMini && this._state === 'playing';
    this.releaseEnemyAt(i);
    if (kind === K_BOMB && this._state === 'playing') {
      // Shot down safely: detonates harmlessly to the player, frying surrounding bugs
      this.pendingBombBlasts.push({ x: ex, z: ez, radius: 5.4, enemyDmg: 72, playerDmg: 0, bossDmg: 0.7, color: 0xffa928, fromPlayer: true });
      this.addLabel(ex, 3.2, ez, 'БЕЗОПАСНЫЙ СБРОС!', '#ffa928', 14);
    }
    if (spawnMinis) {
      for (let m = 0; m < 3; m++) {
        const a = (m / 3) * Math.PI * 2 + this.rand();
        this.spawnEnemy(K_NULL, ex + Math.sin(a) * 1.4, ez + Math.cos(a) * 1.4, true);
      }
    }
    if (mult >= 3 && this.rand() < 0.2) this.addLabel(ex + (this.rand() - 0.5) * 2.2, 2.2 + this.rand() * 1.1, ez, `+${pts}`, '#c6ff3e', 13);
  }

  private damagePlayer(amount: number, killer: string): void {
    if (this.invuln > 0 || this._state !== 'playing') return;
    amount *= this.roleMods().incomingDamageMul;
    this.hp -= amount;
    this.invuln = 0.62;
    this.hurtFlash = 0.45;
    this.shake = Math.max(this.shake, 0.55);
    this.combo = Math.floor(this.combo * 0.4);
    this.comboTimer = this.combo > 0 ? 2.0 : 0;
    this.audio.sfx('hurt');
    this.spawnBurst(this.px, 1.3, this.pz, 14, 0xff4b63, 10);
    this.addLabel(this.px, 3.8, this.pz, `-${Math.round(amount)}`, '#ff4b63', 20);

    if (this.hp <= 0) {
      if (this.secondWindReady) {
        this.secondWindReady = false;
        const windHeal = this.gradeHeal(35);
        this.hp = windHeal;
        this.invuln = 2.0;
        this.hotfix = 100;
        this.addLabel(this.px, 4.8, this.pz, `КОСТЫЛЬ В ПРОДЕ СРАБОТАЛ! +${Math.round(windHeal)} HP`, '#c6ff3e', 22);
        this.addShockwave(this.px, this.pz, 12, 0xc6ff3e, 0.5);
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          if (Math.hypot(this.enemies[i].x - this.px, this.enemies[i].z - this.pz) < 10) this.damageEnemyAt(i, 120, 16);
        }
        this.emit();
        return;
      }
      this.triggerGameOver(killer);
    }
  }

  private nearestEnemy(x: number, z: number, maxRange: number): { x: number; z: number; isBoss: boolean; idx: number } | null {
    let best = maxRange * maxRange;
    let bx = 0;
    let bz = 0;
    let isBoss = false;
    let bIdx = -1;
    let found = false;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const d2 = (e.x - x) * (e.x - x) + (e.z - z) * (e.z - z);
      if (d2 < best) {
        best = d2;
        bx = e.x;
        bz = e.z;
        isBoss = false;
        bIdx = i;
        found = true;
      }
    }
    if (this.bossActive) {
      const d2 = (this.bossX - x) * (this.bossX - x) + (this.bossZ - z) * (this.bossZ - z);
      if (d2 < best) {
        bx = this.bossX;
        bz = this.bossZ;
        isBoss = true;
        found = true;
      }
    }
    if (this.pipelineNodeActive()) {
      const d2 = (this.incidentSpawnX - x) * (this.incidentSpawnX - x) + (this.incidentSpawnZ - z) * (this.incidentSpawnZ - z);
      if (d2 < best) {
        bx = this.incidentSpawnX;
        bz = this.incidentSpawnZ;
        isBoss = false;
        found = true;
      }
    }
    return found ? { x: bx, z: bz, isBoss, idx: bIdx } : null;
  }

  // ───────────────────────── Fixed-step simulation ─────────────────────────

  private mix(prev: number, curr: number): number {
    return prev + (curr - prev) * this.renderAlpha;
  }

  private capturePrevState(): void {
    this.prevPx = this.px;
    this.prevPz = this.pz;
    this.prevAimAngle = this.aimAngle;
    this.prevAmbientTime = this.ambientTime;
    this.prevBossX = this.bossX;
    this.prevBossZ = this.bossZ;
    this.prevBossAngle = this.bossAngle;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      e.prevX = e.x;
      e.prevZ = e.z;
      e.prevAngle = e.angle;
    }
    for (let i = 0; i < this.bullets.length; i++) {
      const b = this.bullets[i];
      b.prevX = b.x;
      b.prevZ = b.z;
    }
    for (let i = 0; i < this.eBullets.length; i++) {
      const b = this.eBullets[i];
      b.prevX = b.x;
      b.prevZ = b.z;
    }
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      p.prevX = p.x;
      p.prevZ = p.z;
    }
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.prevX = p.x;
      p.prevY = p.y;
      p.prevZ = p.z;
    }
  }

  private snapPrevState(): void {
    this.capturePrevState();
    this.renderAlpha = 1;
  }

  private update(dt: number): void {
    if (this.disposed) return;
    this.capturePrevState();
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.camPunch = Math.max(0, this.camPunch - dt);

    if (this._state !== 'paused' && this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    }
    if (this._state !== 'paused') {
      if (this.bossHpFlash > 0) this.bossHpFlash = Math.max(0, this.bossHpFlash - dt);
      if (this.bossLineTimer > 0) {
        this.bossLineTimer = Math.max(0, this.bossLineTimer - dt);
        if (this.bossLineTimer <= 0) this.bossLine = null;
      }
      if (this.bossFinisherTimer > 0) {
        this.bossFinisherTimer = Math.max(0, this.bossFinisherTimer - dt);
        if (this.bossFinisherTimer <= 0 && this._state === 'playing') this.completeBossFinisher();
      }
    }
    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.09;
      this.emit();
    }

    // Global pause handling works from any active run state
    if (this._state === 'paused') {
      if (this.input.consumeAction('Escape') || this.input.consumeAction('KeyP')) this.resumeRun();
      this.input.clearActions();
      return;
    }

    this.advanceStageTransition(dt);

    if (this._state === 'title') {
      this.ambientTime += dt;
      if (this.input.consumeAction('Space') || this.input.consumeAction('Enter')) {
        this.startRun();
        return;
      }
      this.input.clearActions();
      this.updateTitleScene(dt);
      this.updateParticles(dt);
      this.updateLabels(dt);
      return;
    }

    if (this._state === 'gameover') {
      if (this.input.consumeAction('Space') || this.input.consumeAction('Enter')) {
        this.startRun();
        return;
      }
      this.input.clearActions();
      this.updateParticles(dt);
      this.updateLabels(dt);
      this.updateShockwaves(dt);
      return;
    }

    if (this._state === 'victory') {
      if (this.input.consumeAction('Space') || this.input.consumeAction('Enter')) {
        this.startRun();
        return;
      }
      this.input.clearActions();
      this.updateParticles(dt);
      this.updateLabels(dt);
      this.updateShockwaves(dt);
      // Gentle idle bob on player during victory
      this.px += Math.sin(this.ambientTime * 0.5) * 0;
      return;
    }

    if (this._state === 'upgrade') {
      if (this.input.consumeAction('Digit1')) this.pickUpgrade(0);
      else if (this.input.consumeAction('Digit2')) this.pickUpgrade(1);
      else if (this.input.consumeAction('Digit3')) this.pickUpgrade(2);
      else if (this.input.consumeAction('KeyR')) this.rerollUpgrades();
      this.input.clearActions();
      this.updateParticles(dt);
      this.updateLabels(dt);
      this.updateShockwaves(dt);
      return;
    }

    // Playing
    if (this.input.consumeAction('Escape') || this.input.consumeAction('KeyP')) {
      this.togglePause();
      return;
    }
    if (this.input.consumeAction('Space') || this.input.consumeAction('ShiftLeft') || this.input.consumeAction('ShiftRight')) {
      this.tryDash();
    }
    if (this.input.consumeAction('KeyE') || this.input.consumeAction('KeyQ') || this.input.consumeAction('MouseRight')) {
      this.tryHotfix();
    }
    if (this._state !== 'playing') {
      this.input.clearActions();
      this.updateParticles(dt);
      return;
    }
    if (this.input.consumeAction('Digit1')) this.equipBySlot(0);
    if (this.input.consumeAction('Digit2')) this.equipBySlot(1);
    if (this.input.consumeAction('Digit3')) this.equipBySlot(2);
    if (this.input.consumeAction('Digit4')) this.equipBySlot(3);
    if (this.input.consumeAction('Digit5')) this.equipBySlot(4);
    if (this.input.consumeAction('KeyC') || this.input.consumeAction('Tab')) this.cycleWeapon(1);
    this.input.clearActions();

    if (this.bannerTimer <= 0.15 && this.pendingBanners.length > 0) {
      const nb = this.pendingBanners.shift()!;
      this.showBanner(nb.title, nb.sub, nb.tone, 3.6);
    }

    this.careerSaveTimer -= dt;
    if (this.careerSaveTimer <= 0) {
      this.careerSaveTimer = 4;
      this.checkCareerMerits();
      this.career.save();
    }

    if (this.hitStop > 0) {
      this.hitStop -= dt;
      this.updateParticles(dt);
      return;
    }

    this.ambientTime += dt;
    this.runTime += dt;
    this.shoutCooldown = Math.max(0, this.shoutCooldown - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    const dashWasCooling = this.dashCooldown > 0;
    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (dashWasCooling && this.dashCooldown <= 0) this.dashCharges = this.dashMaxCharges();
    if (this.debugFireLocked) this.fireCd = 999;
    else this.fireCd -= dt;
    this.gunRecoil = Math.max(0, this.gunRecoil - dt * 10);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Contextual tutorial hints during the first 28 seconds
    if (this.gatePhase) {
      this.hintText = 'Забеги в один из шлюзов';
    } else if (this.hintText === 'Забеги в один из шлюзов') {
      this.hintText = null;
    } else if (this.wave === 1 && !this.endless) {
      if (this.runTime < 8) {
        this.hintText = this.isTouchDevice() ? 'Веди пальцем слева, чтобы двигаться · Бот стреляет сам!' : 'WASD / стрелки — движение · Автоогонь включён · Зажми ЛКМ для прицельного залпа';
      } else if (this.runTime < 16) {
        this.hintText = this.isTouchDevice() ? 'Кнопка «РЫВОК» — короткая неуязвимость · Копи «ХОТФИКС» до 100%!' : 'SPACE / SHIFT — рывок с неуязвимостью · Заполненная кружка — жми E на ХОТФИКС!';
      } else if (this.runTime < 26) {
        this.hintText = 'Лови кофе для лечения. Серии багов растят комбо-множитель до ×8!';
      } else {
        this.hintText = null;
      }
    } else if (this.runTime > 30) {
      this.hintText = null;
    }

    this.updatePlayer(dt);
    if (this._state !== 'playing') return;
    this.updateEnvironment(dt);
    if (this._state !== 'playing') return;
    if (this.gatePhase) {
      this.updateGatePhase(dt);
      this.updateParticles(dt);
      this.updateLabels(dt);
      this.updateShockwaves(dt);
      return;
    }
    this.updateWaveDirector(dt);
    if (this._state !== 'playing') return;
    this.updatePortals(dt);
    if (this._state !== 'playing') return;
    this.updateBullets(dt);
    if (this._state !== 'playing') return;
    this.updateBurningZones(dt);
    if (this._state !== 'playing') return;
    this.updateEnemies(dt);
    if (this._state !== 'playing') return;
    this.updateVents(dt);
    if (this._state !== 'playing') return;
    this.updateIncidents(dt);
    if (this._state !== 'playing') return;
    this.flushBombBlasts();
    if (this._state !== 'playing') return; // wave transition or death may occur mid-step
    if (this.bossActive && this.bossFinisherTimer <= 0) this.updateBoss(dt);
    if (this._state !== 'playing') return;
    this.updateEnemyBullets(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    this.updateLabels(dt);
    this.updateShockwaves(dt);

    this.audio.setIntensity(Math.min(1, 0.18 + this.combo * 0.012 + this.wave * 0.045), this.bossActive);
  }

  private updateTitleScene(dt: number): void {
    // Bot playfully tracks ambient bugs on the title screen
    const t = this.ambientTime;
    this.px = 5.2 + Math.sin(t * 0.45) * 2.2;
    this.pz = 1.5 + Math.cos(t * 0.6) * 1.8;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const baseA = e.seed + t * (0.14 + (i % 3) * 0.04);
      const tx = Math.sin(baseA) * (13 + (i % 4) * 2.2) + 2;
      const tz = Math.cos(baseA) * (12 + (i % 3) * 2.4) - 2;
      e.vx = (tx - e.x) * 1.5;
      e.vz = (tz - e.z) * 1.5;
      e.x += e.vx * dt;
      e.z += e.vz * dt;
      e.angle = Math.atan2(e.vx, e.vz);
    }
    this.aimAngle = t * 0.7;
  }

  private updatePlayer(dt: number): void {
    let dx = this.input.moveX;
    let dz = -this.input.moveZ;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const dashSpeed = 43;
      this.px += this.dashDirX * dashSpeed * dt;
      this.pz += this.dashDirZ * dashSpeed * dt;
      const dashed = this.applyConveyorPush(this.px, this.pz, dt);
      this.px = dashed.x;
      this.pz = dashed.z;
      this.pvx = this.dashDirX * dashSpeed;
      this.pvz = this.dashDirZ * dashSpeed;
      if (Math.floor(this.ambientTime * 60) % 2 === 0) this.spawnBurst(this.px, 0.6, this.pz, 1, 0x33e6dc, 2);

      // Dash impact damage to enemies passed through
      const dashLvl = this.upgrades.dash ?? 0;
      const dashDmg = 30 + dashLvl * 24;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.dashStamp !== this.dashCounter && Math.hypot(e.x - this.px, e.z - this.pz) < e.radius + 1.7) {
          e.dashStamp = this.dashCounter;
          this.damageEnemyAt(i, dashDmg, 14);
        }
      }
      if (this.bossActive && Math.hypot(this.bossX - this.px, this.bossZ - this.pz) < 3.8 && this.invuln > 0) {
        // Passing through boss during dash grants bonus hotfix once per dash via boss dashStamp trick
        if (this.bossDashStamp !== this.dashCounter) {
          this.bossDashStamp = this.dashCounter;
          this.hotfix = Math.min(100, this.hotfix + 12);
          this.addLabel(this.px, 3.6, this.pz, 'НА ГРАНИ! +ХОТФИКС', '#33e6dc', 16);
          this.score += 50;
        }
      }
    } else {
      const speed = 11.6 * (1 + 0.12 * (this.upgrades.speed ?? 0)) * this.roleMods().moveSpeedMul;
      this.pvx = dx * speed;
      this.pvz = dz * speed;
      this.px += this.pvx * dt;
      this.pz += this.pvz * dt;
      const walked = this.applyConveyorPush(this.px, this.pz, dt);
      this.px = walked.x;
      this.pz = walked.z;
      if (dx !== 0 || dz !== 0) {
        this.sprintTrailCd -= dt;
        if (this.sprintTrailCd <= 0) {
          this.sprintTrailCd = 0.08;
          this.spawnBurst(this.px, 0.2, this.pz, 1, (this.upgrades.speed ?? 0) > 0 ? 0xc6ff3e : 0x33e6dc, 2.5);
        }
      }
    }

    if (this.bossKnockTimer > 0) {
      this.bossKnockTimer = Math.max(0, this.bossKnockTimer - dt);
      this.px += this.bossKnockX * BOSS_PHASE_KNOCKBACK_SPEED * dt;
      this.pz += this.bossKnockZ * BOSS_PHASE_KNOCKBACK_SPEED * dt;
    }

    // Arena circle clamp
    const r = Math.hypot(this.px, this.pz);
    if (r > PLAYER_LIMIT) {
      this.px = (this.px / r) * PLAYER_LIMIT;
      this.pz = (this.pz / r) * PLAYER_LIMIT;
    }
    const resolvedPlayer = resolveCoverCollision(this.px, this.pz, PLAYER_COVER_RADIUS, this.covers);
    this.px = resolvedPlayer.x;
    this.pz = resolvedPlayer.z;

    // Aim: raycast mouse to arena plane; otherwise face nearest target / movement
    this.ndc.set((this.input.mouseX / window.innerWidth) * 2 - 1, -(this.input.mouseY / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    if (this.raycaster.ray.intersectPlane(this.aimPlane, this.aimPoint)) {
      // valid
    }

    const manualAim = this.input.mouseDown && this.input.hasMouse && !this.isTouchDevice();
    let targetAngle = this.aimAngle;
    let canShoot = false;
    if (manualAim) {
      targetAngle = Math.atan2(this.aimPoint.x - this.px, this.aimPoint.z - this.pz);
      canShoot = true;
    } else {
      const nearest = this.nearestEnemy(this.px, this.pz, 29);
      if (nearest) {
        targetAngle = Math.atan2(nearest.x - this.px, nearest.z - this.pz);
        canShoot = true;
      } else if (Math.hypot(dx, dz) > 0.2) {
        targetAngle = Math.atan2(dx, dz);
      } else if (this.input.hasMouse) {
        targetAngle = Math.atan2(this.aimPoint.x - this.px, this.aimPoint.z - this.pz);
      }
    }
    this.aimAngle = targetAngle;

    if (canShoot && this.fireCd <= 0) {
      const w = getWeaponSpec(this.career.data.equippedWeapon);
      const frLvl = this.upgrades.firerate ?? 0;
      const multLvl = this.upgrades.multishot ?? 0;
      const dmgLvl = this.upgrades.damage ?? 0;
      this.fireCd = 1 / (w.baseRate * Math.pow(1.2, frLvl) * this.roleMods().fireRateMul);
      this.shotCounter++;
      this.shotsFired++;
      const volleyId = this.allocPlayerVolleyId();
      const dmg = w.baseDamage * Math.pow(1.28, dmgLvl) * this.careerDamageMul * this.playerProjectileDamageMul();
      this.lastPlayerShotDamage = dmg;
      const bSpeed = w.projSpeed * (1 + 0.12 * dmgLvl);
      const muzzleX = this.px + Math.sin(targetAngle) * 1.35;
      const muzzleZ = this.pz + Math.cos(targetAngle) * 1.35;

      if (w.parallel) {
        const lanes = Math.min(6, w.baseCount + multLvl);
        const spacing = 0.62;
        const perpX = Math.cos(targetAngle);
        const perpZ = -Math.sin(targetAngle);
        const tracing = w.id === 'rail' && this.isWeaponEvolutionActive('rail');
        for (let i = 0; i < lanes; i++) {
          const off = (i - (lanes - 1) / 2) * spacing;
          const beam = this.spawnBullet(muzzleX + perpX * off, muzzleZ + perpZ * off, targetAngle, bSpeed, dmg, false, false, w.style, w.pierce, 0, true, w.life, volleyId);
          if (beam && tracing) beam.canBranch = true;
        }
      } else if (w.id === 'macro' && this.isWeaponEvolutionActive('macro')) {
        const fanCount = Math.min(5, 1 + multLvl);
        const count = Math.max(AUTOCOMPLETE_SHOT_COUNT, fanCount);
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          this.spawnBullet(this.px + Math.sin(a) * 1.35, this.pz + Math.cos(a) * 1.35, a, bSpeed, dmg, false, false, w.style, w.pierce, w.splash, w.ignoreShield, w.life, volleyId);
        }
      } else {
        const count = w.id === 'plasma'
          ? Math.min(12, w.baseCount + multLvl * 2)
          : w.id === 'void'
            ? Math.min(3, 1 + Math.floor(multLvl / 2))
            : Math.min(5, 1 + multLvl);
        const canary = w.id === 'plasma' && this.isWeaponEvolutionActive('plasma');
        const volley = canary ? this.beginPlasmaVolley(volleyId) : null;
        for (let i = 0; i < count; i++) {
          const a = targetAngle + (i - (count - 1) / 2) * w.spread;
          const shot = this.spawnBullet(muzzleX, muzzleZ, a, bSpeed, dmg, false, false, w.style, w.pierce, w.splash, w.ignoreShield, w.life, volleyId);
          if (shot && volley) this.attachPlasmaVolleyBullet(volley, shot, i);
        }
        if (volley && volley.remaining <= 0) this.finishPlasmaVolley(volley);
      }

      const rocketLvl = this.upgrades.rockets ?? 0;
      if (rocketLvl > 0 && this.shotCounter % Math.max(4, 9 - rocketLvl) === 0) {
        this.spawnBullet(muzzleX, muzzleZ, targetAngle, bSpeed * 0.82, 21 * Math.pow(1.28, dmgLvl) * (2.2 + rocketLvl * 0.6) * this.playerProjectileDamageMul(), true, false, 0, 0, 0, false, 0, volleyId);
      }
      this.gunRecoil = 1;
      this.audio.sfx('shoot');
      if (this.debugSingleVolley) {
        this.debugSingleVolley = false;
        this.debugFireLocked = true;
        this.fireCd = 999;
      }
    }

    // Orbiting ducks damage & knockback
    const ducks = this.upgrades.ducks ?? 0;
    for (let d = 0; d < this.duckBlastCd.length; d++) {
      this.duckBlastCd[d] = Math.max(0, this.duckBlastCd[d] - dt);
    }
    if (ducks > 0) {
      const duckBlast = this.isWeaponEvolutionActive('void');
      const duckDmg = 24 + ducks * 7;
      for (let d = 0; d < ducks; d++) {
        const a = this.ambientTime * 3.6 + (d / ducks) * Math.PI * 2;
        const dxp = this.px + Math.sin(a) * 3.3;
        const dzp = this.pz + Math.cos(a) * 3.3;
        let touched = false;
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          if (e.orbCd <= 0 && Math.hypot(e.x - dxp, e.z - dzp) < e.radius + 1.15) {
            e.orbCd = 0.42;
            this.damageEnemyAt(i, duckDmg, 16);
            touched = true;
          }
        }
        if (duckBlast && touched && this.duckBlastCd[d] <= 0) {
          this.duckBlastCd[d] = DUCK_BLAST_COOLDOWN;
          this.explodeDuckBlast(dxp, dzp, duckDmg);
        }
      }
    }
    this.duckBossCd -= dt;
    if (ducks > 0 && this.bossActive && this.duckBossCd <= 0) {
      for (let d = 0; d < ducks; d++) {
        const a = this.ambientTime * 3.6 + (d / ducks) * Math.PI * 2;
        const dxp = this.px + Math.sin(a) * 3.3;
        const dzp = this.pz + Math.cos(a) * 3.3;
        if (Math.hypot(this.bossX - dxp, this.bossZ - dzp) < 3.7) {
          this.damageBoss(26 + ducks * 8, dxp, dzp);
          this.duckBossCd = 0.3;
          break;
        }
      }
    }

    // Companion microservice drones
    const drones = this.upgrades.drones ?? 0;
    if (drones > 0) {
      this.droneShootCd -= dt;
      if (this.droneShootCd <= 0) {
        this.droneShootCd = 0.85;
        for (let d = 0; d < drones; d++) {
          const a = -this.ambientTime * 2.4 + (d / drones) * Math.PI * 2;
          const sx = this.px + Math.sin(a) * 2.5;
          const sz = this.pz + Math.cos(a) * 2.5;
          const target = this.nearestEnemy(sx, sz, 17);
          if (target) {
            const ang = Math.atan2(target.x - sx, target.z - sz);
            this.spawnBullet(sx, sz, ang, 38, 13 + drones * 5, false, true);
          }
        }
      }
    }
  }

  private duckBossCd = 0;
  private bossDashStamp = 0;
  private shoutCooldown = 0;

  private updateWaveDirector(dt: number): void {
    if (this.gatePhase) return;
    if (this.waveSpawnDelay > 0) {
      this.waveSpawnDelay -= dt;
      return;
    }
    const diff = DIFFICULTIES[this.difficulty];

    if (this.wave % 5 === 0) {
      // Boss wave — arrives on a flank so its silhouette stays clear of center banners
      if (!this.bossSpawned) {
        this.bossSpawned = true;
        const side = this.rand() > 0.5 ? 1 : -1;
        let bx = this.px + side * 14;
        let bz = this.pz - 5;
        const br = Math.hypot(bx, bz);
        if (br > 20) {
          bx = (bx / br) * 20;
          bz = (bz / br) * 20;
        }
        this.queuePortal(99, bx, bz, 1.8);
      }
      if (this.bossIntroActive()) return;
      this.minionTimer -= dt;
      const mobile = window.innerWidth < 700;
      const minionCap = mobile ? 9 : 14;
      if (this.minionTimer <= 0) {
        this.minionTimer = Math.max(2.8, 6.0 - this.wave * 0.12)
          * this.loopSpawnMultiplier()
          * (this.activeGateEffect === 'urgentPatch' ? URGENT_PATCH_SPAWN_INTERVAL_MUL : 1);
        if (this.enemies.length < minionCap) {
          const count = this.wave >= 10 ? 4 : 3;
          for (let i = 0; i < count; i++) this.spawnAroundEdge(this.pickEnemyKind(), 12);
        }
      }
      return;
    }

    if (this.killsInWave >= this.waveQuota) {
      this.onWaveCleared();
      return;
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = (Math.max(0.44, 1.45 - this.wave * 0.1) / diff.spawnMul)
        * this.loopSpawnMultiplier()
        * (this.activeGateEffect === 'urgentPatch' ? URGENT_PATCH_SPAWN_INTERVAL_MUL : 1);
      const mobile = window.innerWidth < 700;
      const activeCap = mobile ? Math.min(34, 14 + this.wave * 2) : Math.min(46, 16 + this.wave * 3);
      if (this.spawnedCount < this.waveQuota && this.enemies.length + this.pendingPortalCount() < activeCap) {
        const batch = this.rand() < (this.wave >= 6 ? 0.45 : 0.38) ? 2 : 1;
        for (let b = 0; b < batch && this.spawnedCount < this.waveQuota; b++) {
          this.spawnAroundEdge(this.pickEnemyKind(), 11);
          this.spawnedCount++;
        }
      }
    }
  }

  private updatePortals(dt: number): void {
    for (const p of this.portals) {
      if (!p.active) continue;
      if (p.kind !== 99 && this.bossIntroActive()) continue;
      p.timer -= dt;
      if (p.timer <= 0) {
        p.active = false;
        if (p.kind === 99) this.spawnBoss(p.x, p.z);
        else this.spawnEnemy(p.kind, p.x, p.z, false);
      }
    }
  }

  private updateBullets(dt: number): void {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      if (this._state !== 'playing') break;
      const b = this.bullets[i];
      if (!b || !b.alive) continue;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      this.tryBranchRailBeam(b);
      if (b.life <= 0 || Math.hypot(b.x, b.z) > ARENA_RADIUS + 1.5) {
        this.removeBullet(b, i);
        continue;
      }

      let consumed = false;
      if (this.bossActive && b.uid !== this.bossLastBulletUid) {
        const bd = Math.hypot(b.x - this.bossX, b.z - this.bossZ);
        if (bd < 2.5 + b.radius) {
          this.bossLastBulletUid = b.uid;
          this.noteCanaryHit(b, b.x, b.z);
          if (b.isRocket) {
            this.explodeRocket(b);
            consumed = true;
          } else if (b.splash > 0) {
            this.explodeSplash(b);
            consumed = true;
          } else {
            this.damageBoss(b.damage, b.x, b.z, b.volleyId);
            this.audio.sfx('hit');
            if (b.pierce > 0) b.pierce--;
            else consumed = true;
          }
          if (this._state !== 'playing' || !b.alive) break;
        }
      }

      if (!consumed) {
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (e.lastBulletUid === b.uid) continue;
          const dx = e.x - b.x;
          const dz = e.z - b.z;
          const rr = e.radius + b.radius;
          if (dx * dx + dz * dz < rr * rr) {
            e.lastBulletUid = b.uid;
            this.noteCanaryHit(b, b.x, b.z);
            if (b.isRocket) {
              this.explodeRocket(b);
              consumed = true;
            } else if (b.splash > 0) {
              this.explodeSplash(b);
              consumed = true;
            } else {
              const forceFreeze = b.style === 1 && !b.fromDrone && this.isWeaponEvolutionActive('laser');
              this.damageEnemyAt(j, b.damage, 4.5, true, b.x - b.vx * 0.06, b.z - b.vz * 0.06, b.ignoreShield, forceFreeze);
              if (!b.fromDrone) this.audio.sfx('hit');
              if (b.pierce > 0) b.pierce--;
              else consumed = true;
            }
            break;
          }
        }
      }
      if (!consumed && this.pipelineNodeActive() && !this.pipelineHitUids.has(b.uid)) {
        const dx = this.incidentSpawnX - b.x;
        const dz = this.incidentSpawnZ - b.z;
        const rr = PIPELINE_NODE_RADIUS + b.radius;
        if (dx * dx + dz * dz < rr * rr) {
          this.pipelineHitUids.add(b.uid);
          this.pipelineLastBulletUid = b.uid;
          this.noteCanaryHit(b, b.x, b.z);
          if (b.isRocket) {
            this.explodeRocket(b);
            consumed = true;
          } else if (b.splash > 0) {
            this.explodeSplash(b);
            consumed = true;
          } else {
            this.damagePipelineNode(b.damage, b.x, b.z);
            if (!b.fromDrone) this.audio.sfx('hit');
            if (b.pierce > 0) b.pierce--;
            else consumed = true;
          }
        }
      }
      if (consumed) this.removeBullet(b, i);
    }
  }

  private clearEvolutionRuntime(): void {
    for (const zone of this.burningZones) {
      zone.active = false;
      zone.life = 0;
      zone.tickCd = 0;
    }
    for (const volley of this.plasmaVolleys) {
      volley.alive = false;
      volley.remaining = 0;
      volley.placed = false;
    }
    for (let i = 0; i < this.duckBlastCd.length; i++) this.duckBlastCd[i] = 0;
    this.canaryRingMesh.count = 0;
    this.canaryDiscMesh.count = 0;
    this.canaryFlameMesh.count = 0;
  }

  private beginPlasmaVolley(id = 0): PlasmaVolley | null {
    let slot: PlasmaVolley | null = null;
    for (const volley of this.plasmaVolleys) {
      if (!volley.alive) {
        slot = volley;
        break;
      }
    }
    if (!slot) slot = this.plasmaVolleys[0] ?? null;
    if (!slot) return null;
    slot.id = id > 0 ? id : this.nextVolleyId++;
    slot.remaining = 0;
    slot.placed = false;
    slot.firstUid = 0;
    slot.firstEndX = 0;
    slot.firstEndZ = 0;
    slot.firstEnded = false;
    slot.alive = true;
    return slot;
  }

  private attachPlasmaVolleyBullet(volley: PlasmaVolley, bullet: Bullet, index: number): void {
    bullet.volleyId = volley.id;
    bullet.volleyIndex = index;
    volley.remaining++;
    if (volley.firstUid === 0) volley.firstUid = bullet.uid;
  }

  private findPlasmaVolley(id: number): PlasmaVolley | null {
    if (id <= 0) return null;
    for (const volley of this.plasmaVolleys) {
      if (volley.alive && volley.id === id) return volley;
    }
    return null;
  }

  private noteCanaryHit(b: Bullet, x: number, z: number): void {
    const volley = this.findPlasmaVolley(b.volleyId);
    if (!volley || volley.placed) return;
    volley.placed = true;
    this.spawnBurningZone(x, z);
  }

  private onPlasmaBulletEnded(b: Bullet): void {
    const volley = this.findPlasmaVolley(b.volleyId);
    if (!volley) return;
    if (b.uid === volley.firstUid && !volley.firstEnded) {
      volley.firstEnded = true;
      volley.firstEndX = b.x;
      volley.firstEndZ = b.z;
    }
    volley.remaining = Math.max(0, volley.remaining - 1);
    if (volley.remaining <= 0) this.finishPlasmaVolley(volley);
  }

  private finishPlasmaVolley(volley: PlasmaVolley): void {
    if (!volley.alive) return;
    if (!volley.placed && this._state === 'playing') {
      this.spawnBurningZone(volley.firstEndX, volley.firstEndZ);
      volley.placed = true;
    }
    volley.alive = false;
    volley.remaining = 0;
  }

  private spawnBurningZone(x: number, z: number): void {
    let slot: BurningZone | null = null;
    for (const zone of this.burningZones) {
      if (!zone.active) {
        slot = zone;
        break;
      }
    }
    if (!slot) {
      slot = this.burningZones[0];
      for (const zone of this.burningZones) {
        if (zone.spawnSeq < slot.spawnSeq) slot = zone;
      }
    }
    slot.active = true;
    slot.x = x;
    slot.z = z;
    slot.radius = CANARY_ZONE_RADIUS;
    slot.maxLife = CANARY_ZONE_LIFETIME;
    slot.life = CANARY_ZONE_LIFETIME;
    slot.tickCd = 0;
    slot.spawnSeq = this.nextZoneSeq++;
    this.spawnBurst(x, 0.6, z, 10, COLORS.canary, 8);
    this.addShockwave(x, z, CANARY_ZONE_RADIUS, COLORS.canary, 0.28);
  }

  private updateBurningZones(dt: number): void {
    for (const zone of this.burningZones) {
      if (!zone.active) continue;
      zone.life -= dt;
      zone.tickCd -= dt;
      if (zone.tickCd <= 0) {
        zone.tickCd += CANARY_ZONE_TICK;
        this.spawnBurst(zone.x, 0.45, zone.z, 3, COLORS.canary, 6);
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          if (this._state !== 'playing') return;
          const e = this.enemies[j];
          if (e && Math.hypot(e.x - zone.x, e.z - zone.z) < zone.radius + e.radius * 0.5) {
            this.damageEnemyAt(j, CANARY_ZONE_DAMAGE, 2, false, zone.x, zone.z, true);
          }
        }
        if (this._state === 'playing' && this.bossActive && Math.hypot(this.bossX - zone.x, this.bossZ - zone.z) < zone.radius + 2.5) {
          this.damageBoss(CANARY_ZONE_DAMAGE * 0.7, zone.x, zone.z);
        }
        if (this._state === 'playing' && this.pipelineNodeActive() && Math.hypot(this.incidentSpawnX - zone.x, this.incidentSpawnZ - zone.z) < zone.radius + PIPELINE_NODE_RADIUS) {
          this.damagePipelineNode(CANARY_ZONE_DAMAGE, zone.x, zone.z);
        }
      }
      if (zone.life <= 0) zone.active = false;
    }
  }

  private explodeDuckBlast(x: number, z: number, damage: number): void {
    this.spawnBurst(x, 1.15, z, 16, 0xff3fb4, 11);
    this.addShockwave(x, z, DUCK_BLAST_RADIUS, 0xffd43b, 0.28);
    for (let j = this.enemies.length - 1; j >= 0; j--) {
      if (this._state !== 'playing') return;
      const e = this.enemies[j];
      if (e && Math.hypot(e.x - x, e.z - z) < DUCK_BLAST_RADIUS + e.radius) {
        this.damageEnemyAt(j, damage, 10, true, x, z, true);
      }
    }
    if (this._state === 'playing' && this.bossActive && Math.hypot(this.bossX - x, this.bossZ - z) < DUCK_BLAST_RADIUS + 2.5) {
      this.damageBoss(damage * 0.8, x, z);
    }
    if (this._state === 'playing' && this.pipelineNodeActive() && Math.hypot(this.incidentSpawnX - x, this.incidentSpawnZ - z) < DUCK_BLAST_RADIUS + PIPELINE_NODE_RADIUS) {
      this.damagePipelineNode(damage, x, z);
    }
  }

  private distPointToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
    const abx = bx - ax;
    const abz = bz - az;
    const lenSq = abx * abx + abz * abz;
    if (lenSq <= 1e-8) return Math.hypot(px - ax, pz - az);
    let t = ((px - ax) * abx + (pz - az) * abz) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
  }

  private tryBranchRailBeam(b: Bullet): void {
    if (!b.canBranch || b.isBranch || b.style !== 4) return;
    if (!this.isWeaponEvolutionActive('rail')) return;
    const drones = this.upgrades.drones ?? 0;
    if (drones <= 0) return;
    for (let d = 0; d < drones; d++) {
      const bit = 1 << d;
      if (b.branchedMask & bit) continue;
      const a = -this.ambientTime * 2.4 + (d / drones) * Math.PI * 2;
      const sx = this.px + Math.sin(a) * 2.5;
      const sz = this.pz + Math.cos(a) * 2.5;
      if (this.distPointToSegment(sx, sz, b.prevX, b.prevZ, b.x, b.z) > RAIL_BRANCH_RANGE) continue;
      b.branchedMask |= bit;
      this.spawnRailBranches(sx, sz, b.damage, b.volleyId);
    }
  }

  private spawnRailBranches(sx: number, sz: number, damage: number, volleyId = 0): void {
    const picked: { x: number; z: number }[] = [];
    for (let n = 0; n < RAIL_BRANCH_COUNT; n++) {
      let best = RAIL_BRANCH_TARGET_RANGE * RAIL_BRANCH_TARGET_RANGE;
      let bx = 0;
      let bz = 0;
      let found = false;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        let used = false;
        for (const p of picked) {
          if (p.x === e.x && p.z === e.z) {
            used = true;
            break;
          }
        }
        if (used) continue;
        const d2 = (e.x - sx) * (e.x - sx) + (e.z - sz) * (e.z - sz);
        if (d2 < best) {
          best = d2;
          bx = e.x;
          bz = e.z;
          found = true;
        }
      }
      if (!found) break;
      picked.push({ x: bx, z: bz });
      const ang = Math.atan2(bx - sx, bz - sz);
      const branch = this.spawnBullet(sx, sz, ang, 68, damage, false, false, 4, 999, 0, true, 0.85, volleyId);
      if (branch) {
        branch.isBranch = true;
        branch.canBranch = false;
      }
    }
  }

  private explodeRocket(b: Bullet): void {
    const radius = 4.6;
    this.audio.sfx('rocket');
    this.spawnBurst(b.x, 1.0, b.z, 20, 0xffa928, 13);
    this.addShockwave(b.x, b.z, radius, 0xffa928, 0.35);
    this.shake = Math.max(this.shake, 0.3);
    for (let j = this.enemies.length - 1; j >= 0; j--) {
      if (this._state !== 'playing') return;
      const e = this.enemies[j];
      if (e && Math.hypot(e.x - b.x, e.z - b.z) < radius + e.radius) {
        this.damageEnemyAt(j, b.damage, 12);
      }
    }
    if (this._state === 'playing' && this.bossActive && Math.hypot(this.bossX - b.x, this.bossZ - b.z) < radius + 2.5) {
      this.damageBoss(b.damage * 0.7, b.x, b.z, b.volleyId);
    }
    if (this._state === 'playing' && this.pipelineNodeActive() && Math.hypot(this.incidentSpawnX - b.x, this.incidentSpawnZ - b.z) < radius + PIPELINE_NODE_RADIUS) {
      this.damagePipelineNode(b.damage, b.x, b.z);
    }
  }

  private explodeSplash(b: Bullet): void {
    const r = b.splash;
    this.audio.sfx('kill');
    this.addShockwave(b.x, b.z, r, 0xff3fb4, 0.3);
    this.spawnBurst(b.x, 1.1, b.z, 14, 0xff3fb4, 10);
    for (let j = this.enemies.length - 1; j >= 0; j--) {
      if (this._state !== 'playing') return;
      const e = this.enemies[j];
      if (e && Math.hypot(e.x - b.x, e.z - b.z) < r + e.radius) {
        this.damageEnemyAt(j, b.damage, 7, true, e.x, e.z, true);
      }
    }
    if (this._state === 'playing' && this.bossActive && Math.hypot(this.bossX - b.x, this.bossZ - b.z) < r + 2.5) {
      this.damageBoss(b.damage * 0.8, b.x, b.z, b.volleyId);
    }
    if (this._state === 'playing' && this.pipelineNodeActive() && Math.hypot(this.incidentSpawnX - b.x, this.incidentSpawnZ - b.z) < r + PIPELINE_NODE_RADIUS) {
      this.damagePipelineNode(b.damage, b.x, b.z);
    }
  }

  private flushBombBlasts(): void {
    while (this.pendingBombBlasts.length > 0 && this._state === 'playing') {
      const b = this.pendingBombBlasts.shift()!;
      this.spawnBurst(b.x, 1.2, b.z, 28, b.color, 15);
      this.addShockwave(b.x, b.z, b.radius, b.color, 0.42);
      this.audio.sfx('rocket');
      this.shake = Math.max(this.shake, 0.45);
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (Math.hypot(e.x - b.x, e.z - b.z) < b.radius + e.radius) {
          this.damageEnemyAt(j, b.enemyDmg, 14, false, b.x, b.z, true, false, b.fromPlayer);
        }
      }
      if (this.bossActive && b.bossDmg > 0 && Math.hypot(this.bossX - b.x, this.bossZ - b.z) < b.radius + 2.5) {
        this.damageBoss(b.enemyDmg * b.bossDmg, b.x, b.z);
      }
      if (b.playerDmg > 0 && Math.hypot(this.px - b.x, this.pz - b.z) < b.radius + 0.4) {
        this.damagePlayer(b.playerDmg, 'bomb');
      }
    }
  }

  private countChampions(): number {
    let n = 0;
    for (const e of this.enemies) if (e.champion) n++;
    return n;
  }

  private resetIncidentRunState(): void {
    this.clearIncidentVisuals();
    this.resetIncidentMechanicState();
    this.incidentPhase = 'idle';
    this.incidentType = null;
    this.incidentTimer = 0;
    this.incidentDelay = 0;
    this.incidentWaveElapsed = 0;
    this.incidentSpawnX = 0;
    this.incidentSpawnZ = 0;
    this.incidentsAutoEnabled = INCIDENTS_AUTO_ENABLED;
    this.bonusUpgradeQueued = false;
    this.bonusUpgradePick = false;
    this.pendingElitePenalty = false;
    this.elitePenaltyAppliedThisWave = false;
    this.lastNormalIncidentType = null;
    this.lastIncidentSfx = null;
    this.incidentSfxLog = [];
    this.hideIncidentIndicator();
  }

  private beginWaveIncident(): void {
    this.clearIncidentVisuals();
    this.resetIncidentMechanicState();
    this.incidentPhase = 'idle';
    this.incidentType = null;
    this.incidentTimer = 0;
    this.incidentDelay = 0;
    this.incidentWaveElapsed = 0;
    this.incidentSpawnX = 0;
    this.incidentSpawnZ = 0;
    this.bonusUpgradePick = false;
    this.elitePenaltyAppliedThisWave = false;
    if (shouldScheduleIncident(this.wave)) {
      const type = pickIncidentType(this.rand, this.lastNormalIncidentType);
      this.scheduleIncident(type);
      this.lastNormalIncidentType = type;
    }
  }

  private scheduleIncident(type: IncidentType): void {
    this.clearIncidentVisuals();
    this.resetIncidentMechanicState();
    this.incidentType = type;
    this.incidentPhase = 'scheduled';
    this.incidentDelay = pickIncidentDelay(this.rand);
    this.incidentTimer = 0;
    this.incidentSpawnX = 0;
    this.incidentSpawnZ = 0;
  }

  private activateIncident(): void {
    if (!this.incidentType) this.incidentType = pickIncidentType(this.rand, this.lastNormalIncidentType);
    const point = pickIncidentSpawnPoint(this.rand, this.vents, SERVICE_ZONE_RADIUS, undefined, (x, z) => this.coverBlocked(x, z));
    this.incidentSpawnX = point.x;
    this.incidentSpawnZ = point.z;
    this.incidentPhase = 'active';
    this.incidentTimer = incidentTimerFor(this.incidentType);
    this.resetIncidentMechanicState();
    if (this.incidentType === 'pipeline') {
      this.pipelineMaxHp = pipelineNodeMaxHp(this.wave, DIFFICULTIES[this.difficulty].hpMul);
      this.pipelineHp = this.pipelineMaxHp;
      this.pipelineSpawnCd = PIPELINE_SPAWN_INTERVAL;
      this.pipelineLastBulletUid = 0;
      this.pipelineHitUids.clear();
    } else if (this.incidentType === 'deploy') {
      const spots = pickDeployArtifactPoints(
        this.rand,
        this.vents,
        undefined,
        undefined,
        undefined,
        undefined,
        (x, z) => this.coverBlocked(x, z) || Math.hypot(x - this.px, z - this.pz) <= DEPLOY_COLLECT_RADIUS + 0.6,
      );
      this.incidentArtifacts = spots.map((spot) => ({ x: spot.x, z: spot.z, collected: false }));
      if (spots[0]) {
        this.incidentSpawnX = spots[0].x;
        this.incidentSpawnZ = spots[0].z;
      }
    }
    this.spawnIncidentVisuals();
    this.playIncidentSfx('incidentStart');
    this.announceIncident(INCIDENT_LABELS[this.incidentType], INCIDENT_REWARDS[this.incidentType], 'cyan');
    this.hideIncidentIndicator();
  }

  private completeIncident(): void {
    if (this.incidentPhase !== 'active') return;
    const type = this.incidentType;
    const rewardX = type === 'deploy' ? this.px : this.incidentSpawnX;
    const rewardZ = type === 'deploy' ? this.pz : this.incidentSpawnZ;
    this.incidentPhase = 'completed';
    this.incidentTimer = 0;
    if (type === 'service') this.bonusUpgradeQueued = true;
    if (type === 'pipeline') this.hotfix = 100;
    if (type === 'deploy') {
      this.hp = Math.min(this.maxHp, this.hp + DEPLOY_HEAL);
      this.hotfix = Math.min(100, this.hotfix + DEPLOY_HOTFIX);
    }
    this.spawnIncidentTokens(rewardX, rewardZ);
    this.clearIncidentVisuals();
    this.playIncidentSfx('incidentSuccess');
    this.announceIncident(INCIDENT_SUCCESS_TITLE, type ? INCIDENT_REWARDS[type] : '', 'lime');
    this.hideIncidentIndicator();
  }

  private failIncident(): void {
    if (this.incidentPhase !== 'active') return;
    this.incidentPhase = 'failed';
    this.incidentTimer = 0;
    this.pendingElitePenalty = true;
    this.clearIncidentVisuals();
    this.playIncidentSfx('incidentFail');
    this.announceIncident(INCIDENT_FAIL_TITLE, 'В следующей волне выйдет золотая элита', 'coral');
    this.hideIncidentIndicator();
  }

  private playIncidentSfx(name: 'incidentStart' | 'incidentSuccess' | 'incidentFail'): void {
    this.lastIncidentSfx = name;
    this.incidentSfxLog.push(name);
    if (this.incidentSfxLog.length > 24) this.incidentSfxLog.shift();
    this.audio.sfx(name);
  }

  private announceIncident(title: string, sub: string, tone: 'lime' | 'coral' | 'cyan'): void {
    if (this.bannerTimer > 0.15 || this.pendingBanners.length > 0) {
      this.pendingBanners.push({ title, sub, tone });
    } else {
      this.showBanner(title, sub, tone, 3.0);
    }
  }

  private hideIncidentIndicator(): void {
    this.incidentIndicator.visible = false;
    this.incidentIndicator.targetOnScreen = false;
  }

  private resolveIncidentOnWaveClear(): void {
    if (this.incidentPhase === 'active') this.failIncident();
    else if (this.incidentPhase === 'scheduled') {
      this.incidentPhase = 'idle';
      this.incidentType = null;
      this.incidentDelay = 0;
      this.incidentTimer = 0;
      this.clearIncidentVisuals();
      this.resetIncidentMechanicState();
    } else {
      this.clearIncidentVisuals();
    }
  }

  private applyPendingElitePenalty(): void {
    if (!this.pendingElitePenalty) return;
    this.pendingElitePenalty = false;
    this.elitePenaltyAppliedThisWave = true;
    this.spawnChampionNearPlayer();
  }

  private updateIncidents(dt: number): void {
    if (this._state !== 'playing') return;
    this.incidentWaveElapsed += dt;

    if (this.incidentPhase === 'scheduled') {
      const timeReady = this.incidentWaveElapsed >= this.incidentDelay;
      const quotaReady = incidentQuotaReached(this.killsInWave, this.waveQuota);
      if (this.incidentsAutoEnabled && (timeReady || quotaReady)) this.activateIncident();
      return;
    }

    if (this.incidentPhase !== 'active') return;
    this.incidentTimer = Math.max(0, this.incidentTimer - dt);
    this.updateActiveIncidentObjective(dt);
    if (this.incidentPhase !== 'active') return;
    if (this.incidentTimer <= 0) this.failIncident();
  }

  private pipelineNodeActive(): boolean {
    return this.incidentPhase === 'active' && this.incidentType === 'pipeline' && this.pipelineHp > 0;
  }

  private resetIncidentMechanicState(): void {
    this.incidentHoldProgress = 0;
    this.pipelineHp = 0;
    this.pipelineMaxHp = 0;
    this.pipelineSpawnCd = 0;
    this.pipelineLastBulletUid = 0;
    this.pipelineHitUids.clear();
    this.pipelineHitFlash = 0;
    this.incidentArtifacts = [];
  }

  private updateActiveIncidentObjective(dt: number): void {
    if (this.incidentType === 'service') {
      const inside = Math.hypot(this.px - this.incidentSpawnX, this.pz - this.incidentSpawnZ) <= SERVICE_ZONE_RADIUS;
      if (inside) this.incidentHoldProgress = Math.min(SERVICE_HOLD_DURATION, this.incidentHoldProgress + dt);
      if (this.incidentHoldProgress >= SERVICE_HOLD_DURATION) this.completeIncident();
      return;
    }

    if (this.incidentType === 'pipeline') {
      this.pipelineHitFlash = Math.max(0, this.pipelineHitFlash - dt);
      this.pipelineSpawnCd -= dt;
      if (this.pipelineSpawnCd <= 0) {
        this.pipelineSpawnCd += PIPELINE_SPAWN_INTERVAL;
        const count = PIPELINE_MINI_MIN + (this.rand() < 0.5 ? 0 : PIPELINE_MINI_MAX - PIPELINE_MINI_MIN);
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + this.rand() * 0.6;
          this.spawnEnemy(0, this.incidentSpawnX + Math.sin(a) * 2.1, this.incidentSpawnZ + Math.cos(a) * 2.1, true);
        }
      }
      return;
    }

    if (this.incidentType === 'deploy') {
      for (let i = 0; i < this.incidentArtifacts.length; i++) {
        const art = this.incidentArtifacts[i];
        if (art.collected) continue;
        if (Math.hypot(this.px - art.x, this.pz - art.z) <= DEPLOY_COLLECT_RADIUS) {
          art.collected = true;
          this.spawnBurst(art.x, 1.2, art.z, 14, COLORS.cyan, 9);
          this.removeDeployArtifactVisual(i);
        }
      }
      if (this.incidentArtifacts.length > 0 && this.incidentArtifacts.every((art) => art.collected)) {
        this.completeIncident();
      }
    }
  }

  private damagePipelineNode(amount: number, hitX: number, hitZ: number): void {
    if (!this.pipelineNodeActive()) return;
    this.pipelineHp -= amount;
    this.pipelineHitFlash = 0.1;
    this.spawnBurst(hitX, 1.6, hitZ, 4, COLORS.cyan, 7);
    if (this.pipelineHp <= 0) {
      this.pipelineHp = 0;
      this.completeIncident();
    }
  }

  private spawnIncidentTokens(x: number, z: number): void {
    for (let i = 0; i < INCIDENT_TOKEN_BURST; i++) {
      const a = (i / INCIDENT_TOKEN_BURST) * Math.PI * 2;
      this.spawnPickup(0, x + Math.sin(a) * 1.6, z + Math.cos(a) * 1.6, INCIDENT_TOKEN_VALUE);
    }
    this.spawnBurst(x, 1.3, z, 22, COLORS.yellow, 11);
  }

  private countIncidentMeshes(): number {
    let n = 0;
    this.scene.traverse((obj) => {
      if (obj.userData?.incident) n++;
    });
    return n;
  }

  private tagIncidentObject(obj: THREE.Object3D): void {
    obj.userData.incident = true;
    obj.traverse((child) => {
      child.userData.incident = true;
    });
    this.scene.add(obj);
    this.incidentMeshes.push(obj);
  }

  private disposeObject3D(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const mat of mats) mat?.dispose();
    });
  }

  private removeIncidentObject(obj: THREE.Object3D): void {
    this.scene.remove(obj);
    this.disposeObject3D(obj);
    this.incidentMeshes = this.incidentMeshes.filter((item) => item !== obj);
    if (this.serviceFillMesh === obj) this.serviceFillMesh = null;
    if (this.pipelineNodeMesh === obj) this.pipelineNodeMesh = null;
  }

  private removeDeployArtifactVisual(index: number): void {
    const mesh = this.deployArtifactMeshes[index];
    if (mesh) {
      this.removeIncidentObject(mesh);
      this.deployArtifactMeshes[index] = null;
    }
    const ring = this.deployArtifactRings[index];
    if (ring) {
      this.removeIncidentObject(ring);
      this.deployArtifactRings[index] = null;
    }
  }

  private clearIncidentVisuals(): void {
    for (const obj of this.incidentMeshes) {
      this.scene.remove(obj);
      this.disposeObject3D(obj);
    }
    this.incidentMeshes = [];
    this.serviceFillMesh = null;
    this.pipelineNodeMesh = null;
    this.deployArtifactMeshes = [];
    this.deployArtifactRings = [];
  }

  private spawnIncidentVisuals(): void {
    this.clearIncidentVisuals();
    if (this.incidentType === 'service') {
      const discGeo = new THREE.CircleGeometry(SERVICE_ZONE_RADIUS, 48);
      discGeo.rotateX(-Math.PI / 2);
      const disc = new THREE.Mesh(
        discGeo,
        new THREE.MeshBasicMaterial({ color: COLORS.cyan, transparent: true, opacity: 0.2, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      disc.position.set(this.incidentSpawnX, 0.06, this.incidentSpawnZ);
      this.tagIncidentObject(disc);

      const ringGeo = new THREE.RingGeometry(SERVICE_ZONE_RADIUS * 0.92, SERVICE_ZONE_RADIUS, 48);
      ringGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: COLORS.yellow, transparent: true, opacity: 0.92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      ring.position.set(this.incidentSpawnX, 0.08, this.incidentSpawnZ);
      this.tagIncidentObject(ring);

      const fillGeo = new THREE.CircleGeometry(1, 40);
      fillGeo.rotateX(-Math.PI / 2);
      const fill = new THREE.Mesh(
        fillGeo,
        new THREE.MeshBasicMaterial({ color: COLORS.cyan, transparent: true, opacity: 0.38, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      fill.position.set(this.incidentSpawnX, 0.09, this.incidentSpawnZ);
      fill.scale.setScalar(0.35);
      this.serviceFillMesh = fill;
      this.tagIncidentObject(fill);
      return;
    }

    if (this.incidentType === 'pipeline') {
      const node = new THREE.Mesh(
        buildPipelineNodeGeometry(),
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.28, emissive: COLORS.cyan, emissiveIntensity: 0.55 }),
      );
      node.position.set(this.incidentSpawnX, 0, this.incidentSpawnZ);
      node.scale.setScalar(1.18);
      this.pipelineNodeMesh = node;
      this.tagIncidentObject(node);

      const ringGeo = new THREE.RingGeometry(1.55, 2.05, 36);
      ringGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: COLORS.yellow, transparent: true, opacity: 0.88, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      ring.position.set(this.incidentSpawnX, 0.07, this.incidentSpawnZ);
      this.tagIncidentObject(ring);
      return;
    }

    if (this.incidentType === 'deploy') {
      const geo = buildDeployArtifactGeometry();
      for (const art of this.incidentArtifacts) {
        const mesh = new THREE.Mesh(
          geo.clone(),
          new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.22, emissive: COLORS.yellow, emissiveIntensity: 0.7 }),
        );
        mesh.position.set(art.x, 0, art.z);
        mesh.scale.setScalar(1.25);
        this.deployArtifactMeshes.push(mesh);
        this.tagIncidentObject(mesh);

        const ringGeo = new THREE.RingGeometry(0.85, 1.2, 28);
        ringGeo.rotateX(-Math.PI / 2);
        const ring = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({ color: COLORS.cyan, transparent: true, opacity: 0.86, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        );
        ring.position.set(art.x, 0.07, art.z);
        this.deployArtifactRings.push(ring);
        this.tagIncidentObject(ring);
      }
      geo.dispose();
    }
  }

  private syncIncidentVisuals(t: number): void {
    if (this.incidentPhase !== 'active') return;
    if (this.incidentType === 'service' && this.serviceFillMesh) {
      const pct = Math.max(0.12, this.incidentHoldProgress / SERVICE_HOLD_DURATION);
      this.serviceFillMesh.scale.setScalar(SERVICE_ZONE_RADIUS * pct);
      this.serviceFillMesh.rotation.y = t * 0.6;
    }
    if (this.pipelineNodeMesh) {
      this.pipelineNodeMesh.position.y = Math.sin(t * 3.2) * 0.08;
      this.pipelineNodeMesh.rotation.y = t * 0.55;
      const mat = this.pipelineNodeMesh.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = this.pipelineHitFlash > 0 ? 1.6 : 0.55 + Math.sin(t * 5) * 0.12;
    }
    for (let i = 0; i < this.deployArtifactMeshes.length; i++) {
      const mesh = this.deployArtifactMeshes[i];
      if (!mesh?.parent) continue;
      mesh.position.y = 0.18 + Math.sin(t * 3.4 + i) * 0.12;
      mesh.rotation.y = t * 1.4 + i;
    }
  }

  private spawnThermalVent(x: number, z: number): void {
    for (const v of this.vents) {
      if (!v.active) {
        v.active = true;
        v.x = x;
        v.z = z;
        v.radius = 3.0;
        v.state = 0;
        v.duration = 1.8;
        v.timer = 1.8;
        v.tickCd = 0;
        this.announceNewThreat('vent', 'ИНЦИДЕНТ: ПЕРЕГРЕВ СТОЕК', 'Оранжевые плиты вот-вот взорвутся жаром — уходи сам и замани туда багов', 'coral');
        return;
      }
    }
  }

  private updateVents(dt: number): void {
    if (this.wave >= 3 && this.waveSpawnDelay <= 0) {
      this.ventSpawnTimer -= dt;
      if (this.ventSpawnTimer <= 0) {
        this.ventSpawnTimer = this.ventIntervalForWave(Math.max(8.0, 17.5 - this.wave * 0.6));
        const count = this.wave >= 9 ? 2 : 1;
        let spawned = 0;
        for (let attempt = 0; attempt < 12 && spawned < count; attempt++) {
          const a = this.rand() * Math.PI * 2;
          const d = 6 + this.rand() * 10;
          const x = this.px + Math.sin(a) * d;
          const z = this.pz + Math.cos(a) * d;
          if (Math.hypot(x - this.px, z - this.pz) < 5.2 || Math.hypot(x, z) > 20) continue;
          if (this.coverBlocked(x, z)) continue;
          this.spawnThermalVent(x, z);
          spawned++;
        }
      }
    }

    for (const v of this.vents) {
      if (!v.active) continue;
      v.timer -= dt;
      if (v.state === 0) {
        if (v.timer <= 0) {
          v.state = 1;
          v.timer = 2.1;
          v.tickCd = 0;
          this.audio.sfx('rocket');
          this.spawnBurst(v.x, 0.5, v.z, 16, 0xffa928, 9);
        }
      } else {
        if (v.tickCd <= 0) {
          v.tickCd = 0.34;
          this.spawnBurst(v.x, 0.4, v.z, 4, 0xffa928, 8);
          for (let j = this.enemies.length - 1; j >= 0; j--) {
            const e = this.enemies[j];
            if (Math.hypot(e.x - v.x, e.z - v.z) < v.radius + e.radius * 0.5) {
              this.damageEnemyAt(j, 30, 2, false, v.x, v.z, true, false, false);
            }
          }
          if (this.bossActive && Math.hypot(this.bossX - v.x, this.bossZ - v.z) < v.radius + 2.5) {
            this.damageBoss(18, v.x, v.z);
          }
          if (Math.hypot(this.px - v.x, this.pz - v.z) < v.radius + 0.4) {
            this.damagePlayer(this.gradeEnvDamage(12 * DIFFICULTIES[this.difficulty].dmgMul), 'overheat');
          }
        } else {
          v.tickCd -= dt;
        }
        if (v.timer <= 0) v.active = false;
      }
    }
  }

  private updateEnemies(dt: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.touchCd = Math.max(0, e.touchCd - dt);
      e.orbCd = Math.max(0, e.orbCd - dt);
      e.blockCd = Math.max(0, e.blockCd - dt);
      e.freezeTimer = Math.max(0, e.freezeTimer - dt);

      const dxp = this.px - e.x;
      const dzp = this.pz - e.z;
      const dist = Math.hypot(dxp, dzp) || 0.001;
      let mx = 0;
      let mz = 0;

      if (e.freezeTimer <= 0) {
        if (e.state === 99) {
          mx = e.vx;
          mz = e.vz;
        } else if (e.kind === K_NULL) {
          const wobble = Math.sin(this.ambientTime * 3 + e.seed) * 0.32;
          const a = Math.atan2(dxp, dzp) + wobble;
          mx = Math.sin(a) * e.speed;
          mz = Math.cos(a) * e.speed;
          e.angle = Math.atan2(dxp, dzp);
        } else if (e.kind === K_RUNNER) {
          if (e.state === 0) {
            e.timer -= dt;
            mx = (dxp / dist) * e.speed;
            mz = (dzp / dist) * e.speed;
            e.angle = Math.atan2(dxp, dzp);
            if (dist < 11.5 && e.timer <= 0) {
              e.state = 1;
              e.timer = 0.68;
              e.lx = dxp / dist;
              e.lz = dzp / dist;
            }
          } else if (e.state === 1) {
            e.timer -= dt;
            e.angle = Math.atan2(e.lx, e.lz);
            if (e.timer <= 0) {
              e.state = 2;
              e.timer = 0.4;
            }
          } else {
            e.timer -= dt;
            mx = e.lx * 23;
            mz = e.lz * 23;
            if (e.timer <= 0) {
              e.state = 0;
              e.timer = 1.2;
            }
          }
        } else if (e.kind === K_MERGE) {
          mx = (dxp / dist) * e.speed;
          mz = (dzp / dist) * e.speed;
          e.angle = Math.atan2(dxp, dzp);
        } else if (e.kind === K_SHIELD) {
          const targetA = Math.atan2(dxp, dzp);
          e.angle = targetA;
          mx = (dxp / dist) * e.speed;
          mz = (dzp / dist) * e.speed;
        } else if (e.kind === K_ROOTKIT) {
          e.angle = Math.atan2(dxp, dzp);
          e.timer -= dt;
          if (e.state === 0) {
            if (dist > 14) { mx = (dxp / dist) * e.speed; mz = (dzp / dist) * e.speed; }
            else if (dist < 9.5) { mx = -(dxp / dist) * e.speed; mz = -(dzp / dist) * e.speed; }
            else {
              const strafe = e.seed % 2 > 1 ? 1 : -1;
              mx = (dzp / dist) * e.speed * 0.6 * strafe;
              mz = -(dxp / dist) * e.speed * 0.6 * strafe;
            }
            if (e.timer < 1.15) {
              // Choose a flank teleport landing near the player and telegraph it
              this.pickRootkitLanding(e);
              e.state = 1;
            } else if (this.telegraphLeadSec() > 0 && e.timer < 1.15 + this.telegraphLeadSec()) {
              this.pickRootkitLanding(e);
            }
          } else {
            // Winding up teleport (stands still so player can read purple circle)
            mx = 0;
            mz = 0;
            if (e.timer <= 0) {
              this.spawnBurst(e.x, 1.5, e.z, 14, 0xc084fc, 9);
              e.x = e.lx;
              e.z = e.lz;
              e.prevX = e.x;
              e.prevZ = e.z;
              this.spawnBurst(e.x, 1.5, e.z, 14, 0x33e6dc, 9);
              e.state = 0;
              e.timer = Math.max(3.4, 6.2 - this.wave * 0.08) + this.rand() * 1.6;
              e.shootCd = 0.25;
              e.lx = 0;
              e.lz = 1;
            }
          }
          e.shootCd -= dt;
          if (e.shootCd <= 0 && e.state === 0 && dist < 27) {
            e.shootCd = Math.max(2.1, 3.4 - this.wave * 0.05);
            const baseA = Math.atan2(dxp, dzp);
            const fan = this.wave >= 11 ? 5 : 3;
            for (let f = 0; f < fan; f++) {
              const a = baseA + (f - (fan - 1) / 2) * 0.26;
              const sp = 11.5 + this.wave * 0.12;
              this.spawnEnemyBullet(e.x, e.z, Math.sin(a) * sp, Math.cos(a) * sp, this.enemyShotDamage(12));
            }
            this.audio.sfx('shoot');
          }
        } else if (e.kind === K_BOMB) {
          e.angle = Math.atan2(dxp, dzp);
          if (e.state === 0) {
            if (dist > 9.5) {
              mx = (dxp / dist) * e.speed;
              mz = (dzp / dist) * e.speed;
            } else {
              e.state = 1;
              e.timer = 2.65;
              this.addLabel(e.x, 3.4, e.z, 'ВЗВОД!', '#ff4b63', 13);
              this.audio.sfx('ui');
            }
          } else {
            e.timer -= dt;
            if (e.timer <= 0) {
              // Unstopped bomb self-destructs: hurts player in circle AND damages bugs.
              // Count it toward wave quota so a leftover self-detonation cannot softlock
              // the wave. Skip killEnemyAt: the player did not shoot it down, so no
              // XP/score/combo/drops and no safe "defused" blast.
              const bx = e.x;
              const bz = e.z;
              this.killsInWave++;
              this.releaseEnemyAt(i);
              this.pendingBombBlasts.push({ x: bx, z: bz, radius: 5.6, enemyDmg: 105, playerDmg: this.enemyShotDamage(22), bossDmg: 0.25, color: 0xff2e4c, fromPlayer: false });
              continue;
            }
          }
        } else if (e.kind === K_DRONE) {
          e.angle = Math.atan2(dxp, dzp);
          const strafe = e.seed % 2 > 1 ? 1 : -1;
          if (dist > 13) {
            mx = (dxp / dist) * e.speed;
            mz = (dzp / dist) * e.speed;
          } else if (dist < 8.5) {
            mx = -(dxp / dist) * e.speed;
            mz = -(dzp / dist) * e.speed;
          } else {
            mx = (dzp / dist) * e.speed * 0.7 * strafe;
            mz = -(dxp / dist) * e.speed * 0.7 * strafe;
          }
          e.shootCd -= dt;
          if (e.shootCd <= 0 && dist < 25) {
            e.shootCd = Math.max(1.7, 2.8 - this.wave * 0.05);
            const baseA = Math.atan2(dxp, dzp);
            const fan = this.wave >= 7 ? 3 : 1;
            for (let f = 0; f < fan; f++) {
              const a = baseA + (f - (fan - 1) / 2) * 0.24;
              const sp = 10.5 + this.wave * 0.15;
              this.spawnEnemyBullet(e.x, e.z, Math.sin(a) * sp, Math.cos(a) * sp, this.enemyShotDamage(11));
            }
          }
        }
      }

      if (e.freezeTimer <= 0 && e.state !== 99) {
        const steered = steerAroundCovers(e.x, e.z, this.px, this.pz, e.radius, this.covers);
        const speed = Math.hypot(mx, mz);
        if (speed > 0.01 && this.covers.length > 0) {
          mx = steered.x * speed;
          mz = steered.z * speed;
        }
      }

      // Knockback velocity decays exponentially
      const decay = Math.exp(-9 * dt);
      e.vx *= decay;
      e.vz *= decay;
      e.x += (mx + e.vx) * dt;
      e.z += (mz + e.vz) * dt;
      const pushed = this.applyConveyorPush(e.x, e.z, dt);
      e.x = pushed.x;
      e.z = pushed.z;
      const resolvedEnemy = resolveCoverCollision(e.x, e.z, e.radius, this.covers);
      e.x = resolvedEnemy.x;
      e.z = resolvedEnemy.z;

      const er = Math.hypot(e.x, e.z);
      if (er > ARENA_RADIUS + 0.5) {
        e.x = (e.x / er) * (ARENA_RADIUS + 0.5);
        e.z = (e.z / er) * (ARENA_RADIUS + 0.5);
      }
      if (e.debugAnchorX != null && e.debugAnchorZ != null) {
        e.x = e.debugAnchorX;
        e.z = e.debugAnchorZ;
        e.vx = 0;
        e.vz = 0;
      }

      // Touch damage
      const touchR = e.radius + 0.85;
      if (dist < touchR && this.invuln <= 0 && e.freezeTimer <= 0) {
        const key = e.kind === K_RUNNER ? 'deadline' : e.kind === K_MERGE ? 'merge' : e.kind === K_DRONE ? 'ddos' : e.kind === K_SHIELD ? 'shield' : e.kind === K_ROOTKIT ? 'rootkit' : e.kind === K_BOMB ? 'bomb' : 'nullbug';
        this.damagePlayer(e.damage, key);
        if (this._state !== 'playing') return;
        if (!e.alive) continue;
        e.vx -= (dxp / dist) * 14;
        e.vz -= (dzp / dist) * 14;
      }
    }

    // Bounded pairwise separation so enemies form a readable crowd instead of stacking
    const n = this.enemies.length;
    for (let i = 0; i < n; i++) {
      const a = this.enemies[i];
      for (let j = i + 1; j < n; j++) {
        const b = this.enemies[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const minD = (a.radius + b.radius) * 0.88;
        const d2 = dx * dx + dz * dz;
        if (d2 < minD * minD && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const push = (minD - d) * 0.5;
          const px = (dx / d) * push;
          const pz = (dz / d) * push;
          a.x -= px;
          a.z -= pz;
          b.x += px;
          b.z += pz;
        }
      }
    }
  }

  private updateBoss(dt: number): void {
    this.bossHitFlash = Math.max(0, this.bossHitFlash - dt);
    this.bossFreeze = Math.max(0, this.bossFreeze - dt);
    const dxp = this.px - this.bossX;
    const dzp = this.pz - this.bossZ;
    const dist = Math.hypot(dxp, dzp) || 0.001;

    if (this.bossIntroTimer > 0) {
      this.bossIntroTimer = Math.max(0, this.bossIntroTimer - dt);
      this.bossAngle = Math.atan2(dxp, dzp);
      if (this.bossIntroTimer <= 0) {
        this.bossState = 'idle';
        this.bossCd = this.gradeBossCd(BOSS_FIRST_ATTACK_CD);
      }
    } else if (this.bossPhaseShiftTimer > 0) {
      this.bossPhaseShiftTimer = Math.max(0, this.bossPhaseShiftTimer - dt);
      this.bossAngle = Math.atan2(dxp, dzp);
      if (this.bossPhaseShiftTimer <= 0) {
        this.bossState = 'idle';
        this.bossCd = this.bossAttackPause();
      }
    } else if (this.bossFreeze <= 0) {
      if (this.bossState === 'idle') {
        const targetA = Math.atan2(dxp, dzp);
        this.bossAngle = targetA;
        if (dist > 7) {
          const steered = steerAroundCovers(this.bossX, this.bossZ, this.px, this.pz, BOSS_COVER_RADIUS, this.covers);
          this.bossX += steered.x * 3.2 * dt;
          this.bossZ += steered.z * 3.2 * dt;
        }
        this.bossCd -= dt;
        if (this.bossCd <= 0) {
          const atk = this.bossAttackIdx++ % 3;
          if (atk === 0) {
            this.bossState = 'windupRing';
            this.bossTimer = 0.85;
          } else if (atk === 1) {
            this.bossState = 'windupCharge';
            this.bossTimer = 0.95;
            this.bossChargeX = dxp / dist;
            this.bossChargeZ = dzp / dist;
            this.bossChargesLeft = this.bossPhase >= 3 ? 1 : 0;
          } else {
            this.bossState = 'summon';
            this.bossTimer = 0.9;
          }
        }
      } else if (this.bossState === 'windupRing') {
        this.bossTimer -= dt;
        this.bossAngle = Math.atan2(dxp, dzp);
        if (this.bossTimer <= 0) {
          this.fireBossRing(0, true);
          this.maybeFireSev2Phase3Fan();
          if (this.bossPhase >= 2) {
            this.bossState = 'windupRing2';
            this.bossTimer = BOSS_RING2_WINDUP_SEC;
          } else {
            this.bossState = 'recover';
            this.bossTimer = 0.85;
          }
        }
      } else if (this.bossState === 'windupRing2') {
        this.bossTimer -= dt;
        this.bossAngle = Math.atan2(dxp, dzp);
        if (this.bossTimer <= 0) {
          const count = 16 + Math.min(12, this.wave);
          this.fireBossRing(Math.PI / count, false);
          this.maybeFireSev2Phase3Fan();
          this.bossState = 'recover';
          this.bossTimer = 0.85;
        }
      } else if (this.bossState === 'windupCharge') {
        this.bossTimer -= dt;
        if (this.bossTimer > 0.35) {
          this.bossChargeX = dxp / dist;
          this.bossChargeZ = dzp / dist;
        }
        this.bossAngle = Math.atan2(this.bossChargeX, this.bossChargeZ);
        if (this.bossTimer <= 0) {
          this.bossState = 'charge';
          this.bossTimer = 0.65;
          this.audio.sfx('dash');
        }
      } else if (this.bossState === 'charge') {
        this.bossTimer -= dt;
        this.bossX += this.bossChargeX * 26 * dt;
        this.bossZ += this.bossChargeZ * 26 * dt;
        const charged = resolveCoverCollision(this.bossX, this.bossZ, BOSS_COVER_RADIUS, this.covers);
        this.bossX = charged.x;
        this.bossZ = charged.z;
        if (this.bossTimer <= 0 || Math.hypot(this.bossX, this.bossZ) > 20.5) {
          const br = Math.hypot(this.bossX, this.bossZ);
          if (br > 20.5) {
            this.bossX = (this.bossX / br) * 20.5;
            this.bossZ = (this.bossZ / br) * 20.5;
          }
          this.addShockwave(this.bossX, this.bossZ, 8, 0xff4b63, 0.45);
          this.shake = Math.max(this.shake, 0.6);
          this.maybeFireSev2Phase3Fan();
          if (this.bossChargesLeft > 0) {
            this.bossChargesLeft -= 1;
            const ndx = this.px - this.bossX;
            const ndz = this.pz - this.bossZ;
            const nd = Math.hypot(ndx, ndz) || 0.001;
            this.bossChargeX = ndx / nd;
            this.bossChargeZ = ndz / nd;
            this.bossState = 'windupCharge';
            this.bossTimer = BOSS_CHARGE2_WINDUP_SEC;
          } else {
            this.bossState = 'recover';
            this.bossTimer = 0.95;
          }
        }
      } else if (this.bossState === 'summon') {
        this.bossTimer -= dt;
        if (this.bossTimer <= 0) {
          let minions = 4 + Math.min(3, Math.floor(this.wave / 5));
          if (this.bossPhase >= 3) minions += BOSS_PHASE3_SUMMON_BONUS;
          for (let i = 0; i < minions; i++) {
            const a = (i / minions) * Math.PI * 2;
            this.queuePortal(i % 2 === 0 ? K_NULL : K_RUNNER, this.bossX + Math.sin(a) * 5.5, this.bossZ + Math.cos(a) * 5.5, 1.1);
          }
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            this.spawnEnemyBullet(this.bossX, this.bossZ, Math.sin(a) * 8, Math.cos(a) * 8, this.enemyShotDamage(10), true);
          }
          this.maybeFireSev2Phase3Fan();
          this.bossState = 'recover';
          this.bossTimer = 0.7;
        }
      } else if (this.bossState === 'recover') {
        this.bossTimer -= dt;
        if (this.bossTimer <= 0) {
          this.bossState = 'idle';
          this.bossCd = this.bossAttackPause();
        }
      }
    }

    const br = Math.hypot(this.bossX, this.bossZ);
    if (br > 21) {
      this.bossX = (this.bossX / br) * 21;
      this.bossZ = (this.bossZ / br) * 21;
    }
    const resolvedBoss = resolveCoverCollision(this.bossX, this.bossZ, BOSS_COVER_RADIUS, this.covers);
    this.bossX = resolvedBoss.x;
    this.bossZ = resolvedBoss.z;

    // Boss body contact
    if (dist < 3.1 && this.invuln <= 0) {
      this.damagePlayer(this.enemyShotDamage(this.bossState === 'charge' ? 26 : 19), 'boss');
    }
  }

  private updateEnemyBullets(dt: number): void {
    for (let i = this.eBullets.length - 1; i >= 0; i--) {
      const b = this.eBullets[i];
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      if (b.life <= 0 || Math.hypot(b.x, b.z) > ARENA_RADIUS + 2) {
        this.releaseEnemyBulletAt(i);
        continue;
      }
      if (pointHitsAnyCover(b.x, b.z, this.covers, 0, ENEMY_BULLET_COVER_RADIUS)) {
        this.spawnBurst(b.x, 1.0, b.z, 4, 0xd4ff4a, 5);
        this.releaseEnemyBulletAt(i);
        continue;
      }
      const d = Math.hypot(b.x - this.px, b.z - this.pz);
      if (d < 1.15) {
        if (this.dashTimer > 0) {
          // Dashing through packets slices them for bonus score
          this.score += 15;
          this.spawnBurst(b.x, 1.1, b.z, 5, 0x33e6dc, 7);
          this.releaseEnemyBulletAt(i);
        } else {
          if (!(this.bossFinisherActive() && b.fromBoss)) {
            this.damagePlayer(b.damage, 'ddos');
          }
          this.releaseEnemyBulletAt(i);
          if (this._state !== 'playing') return;
        }
      }
    }
  }

  private updatePickups(dt: number): void {
    const magnetLvl = this.upgrades.magnet ?? 0;
    const magnetR = 5.2 + magnetLvl * 3.4;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.releasePickupAt(i);
        continue;
      }
      const dx = this.px - p.x;
      const dz = this.pz - p.z;
      const d = Math.hypot(dx, dz) || 0.001;
      if (d < magnetR || d < 3.5) {
        const pull = 28 + (magnetR - d) * 5;
        p.vx = (dx / d) * pull;
        p.vz = (dz / d) * pull;
      } else {
        p.vx *= Math.exp(-4 * dt);
        p.vz *= Math.exp(-4 * dt);
      }
      p.x += p.vx * dt;
      p.z += p.vz * dt;

      if (d < 1.4) {
        if (p.kind === 0) {
          const val = Math.round(p.value * (1 + magnetLvl * 0.2) * DIFFICULTIES[this.difficulty].scoreMul);
          this.score += val;
          this.hotfix = Math.min(100, this.hotfix + 1.5);
          this.tokenWallet += 1;
          this.audio.sfx('pickup');
        } else {
          const coffeeHeal = this.gradeHeal(20);
          this.hp = Math.min(this.maxHp, this.hp + coffeeHeal);
          this.hotfix = Math.min(100, this.hotfix + 22);
          this.career.bump('coffeesUsed');
          this.audio.sfx('coffee');
          this.addLabel(this.px + (this.rand() - 0.5) * 3.2, 4.1 + this.rand() * 0.9, this.pz, `КОФЕ +${Math.round(coffeeHeal)} HP!`, '#ffa928', 17);
          this.spawnBurst(p.x, 1.2, p.z, 12, 0xffa928, 8);
        }
        this.releasePickupAt(i);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.releaseParticleAt(i);
        continue;
      }
      p.vy -= 24 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.1) {
        p.y = 0.1;
        p.vy = Math.abs(p.vy) * 0.42;
        p.vx *= 0.7;
        p.vz *= 0.7;
      }
    }
  }

  private updateLabels(dt: number): void {
    for (const l of this.labels) {
      if (!l.active) continue;
      l.life -= dt;
      l.y += dt * 2.6;
      if (l.life <= 0) l.active = false;
    }
  }

  private updateShockwaves(dt: number): void {
    for (const r of this.shockRings) {
      if (!r.active) continue;
      r.t += dt;
      const k = r.t / r.duration;
      if (k >= 1) {
        r.active = false;
        r.mesh.visible = false;
      } else {
        const ease = 1 - Math.pow(1 - k, 3);
        r.mesh.scale.setScalar(0.3 + ease * r.maxR);
        r.mesh.material.opacity = (1 - k) * 0.85;
      }
    }
  }

  // ───────────────────────── Rendering ─────────────────────────

  private lastRenderNow = performance.now();

  private render(alpha = 1): void {
    if (this.disposed) return;
    this.renderAlpha = Math.max(0, Math.min(1, alpha));
    const now = performance.now();
    const realDt = Math.min(0.1, Math.max(0.001, (now - this.lastRenderNow) / 1000));
    this.lastRenderNow = now;

    // FPS counter + graceful quality degradation
    this.frameCounter++;
    this.fpsAccum += realDt;
    if (this.fpsAccum >= 0.5) {
      this.fps = this.frameCounter / this.fpsAccum;
      this.frameCounter = 0;
      this.fpsAccum = 0;
      if (this._state === 'playing' && this.runTime > 6 && this.quality === 'high' && !this.autoDegraded) {
        if (this.fps < 38) this.lowFpsTime += 0.5;
        else this.lowFpsTime = Math.max(0, this.lowFpsTime - 0.5);
        if (this.lowFpsTime >= 4) {
          this.autoDegraded = true;
          this.setQuality('low');
          this.showBanner('ЭКО-РЕНДЕР ВКЛЮЧЁН', 'Чтобы бой оставался плавным на этом устройстве', 'cyan', 2.4);
        }
      }
    }

    this.applyCurrentStageTheme();
    updateEnvironment(this.env, this.mix(this.prevAmbientTime, this.ambientTime));
    this.syncEnvironmentVisuals();
    this.syncGateMeshes();

    this.syncSceneMeshes(realDt);
    this.renderer.render(this.scene, this.camera);
    this.drawOverlay();

    if (!window.__GAME_READY__) window.__GAME_READY__ = true;
  }

  private syncSceneMeshes(realDt: number): void {
    const t = this.mix(this.prevAmbientTime, this.ambientTime);
    const visPx = this.mix(this.prevPx, this.px);
    const visPz = this.mix(this.prevPz, this.pz);
    const visAim = lerpAngle(this.prevAimAngle, this.aimAngle, this.renderAlpha);
    const visBossX = this.mix(this.prevBossX, this.bossX);
    const visBossZ = this.mix(this.prevBossZ, this.bossZ);
    const visBossAngle = lerpAngle(this.prevBossAngle, this.bossAngle, this.renderAlpha);
    // Player rig pose
    this.playerRig.root.position.set(visPx, 0, visPz);
    this.playerRig.root.rotation.y = visAim;
    const bob = Math.sin(t * 7) * 0.09;
    this.playerRig.body.position.y = bob + (this.dashTimer > 0 ? 0.2 : 0);
    const targetTiltZ = Math.max(-0.28, Math.min(0.28, -this.pvx * 0.02));
    this.playerRig.body.rotation.z += (targetTiltZ - this.playerRig.body.rotation.z) * Math.min(1, realDt * 12);
    this.playerRig.gun.position.z = 0.35 - this.gunRecoil * 0.24;
    this.playerRig.antennaTip.scale.setScalar(this.hotfix >= 100 ? 1.35 + Math.sin(t * 12) * 0.2 : 1);
    this.playerRig.visorMat.emissiveIntensity = this.hurtFlash > 0 ? 2.8 : 0.85;
    this.playerRig.body.visible = true;

    // Ducks
    const duckLvl = this.upgrades.ducks ?? 0;
    const duckEvolved = this.isWeaponEvolutionActive('void');
    if (this.duckMat) {
      if (duckEvolved) {
        this.duckMat.emissive.setHex(0xff3fb4);
        this.duckMat.emissiveIntensity = 1.55 + Math.sin(t * 8) * 0.35;
      } else {
        this.duckMat.emissive.setHex(0x3a2600);
        this.duckMat.emissiveIntensity = 0.4;
      }
    }
    for (let i = 0; i < this.duckMeshes.length; i++) {
      const m = this.duckMeshes[i];
      if (i < duckLvl && this._state !== 'gameover') {
        m.visible = true;
        const a = t * 3.6 + (i / duckLvl) * Math.PI * 2;
        m.position.set(visPx + Math.sin(a) * 3.3, 1.05 + Math.sin(t * 10 + i) * 0.12, visPz + Math.cos(a) * 3.3);
        m.rotation.y = Math.atan2(Math.cos(a), -Math.sin(a));
        m.scale.setScalar(duckEvolved ? 1.22 : 1);
      } else m.visible = false;
    }

    // Companion drones
    const droneLvl = this.upgrades.drones ?? 0;
    const droneEvolved = this.isWeaponEvolutionActive('rail');
    if (this.droneMat) {
      if (droneEvolved) {
        this.droneMat.emissive.setHex(0xffd43b);
        this.droneMat.emissiveIntensity = 1.7 + Math.sin(t * 10) * 0.35;
      } else {
        this.droneMat.emissive.setHex(0x0a3f3c);
        this.droneMat.emissiveIntensity = 0.7;
      }
    }
    for (let i = 0; i < this.droneMeshes.length; i++) {
      const m = this.droneMeshes[i];
      if (i < droneLvl && this._state !== 'gameover') {
        m.visible = true;
        const a = -t * 2.4 + (i / droneLvl) * Math.PI * 2;
        m.position.set(visPx + Math.sin(a) * 2.5, 2.45 + Math.sin(t * 8 + i) * 0.14, visPz + Math.cos(a) * 2.5);
        m.rotation.y = t * 2;
        m.scale.setScalar(droneEvolved ? 1.28 : 1);
      } else m.visible = false;
    }

    // Enemies -> instanced
    const counts = [0, 0, 0, 0, 0, 0, 0];
    const caps = ENEMY_CAPS;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const k = e.kind;
      if (counts[k] >= caps[k]) continue;
      const idx = counts[k]++;
      const mesh = this.enemyMeshes[k];
      const hover = k === K_DRONE || k === K_ROOTKIT ? 0.3 + Math.sin(t * 5 + e.seed) * 0.18 : Math.abs(Math.sin(t * 9 + e.seed)) * 0.14;
      const sq = e.hitFlash > 0 ? e.hitFlash * 4 : 0;
      const lungeStretch = e.kind === K_RUNNER && e.state === 2 ? 0.25 : 0;
      this.dummy.position.set(this.mix(e.prevX, e.x), hover, this.mix(e.prevZ, e.z));
      this.dummy.rotation.set(e.kind === K_RUNNER && e.state === 1 ? -0.2 : 0, lerpAngle(e.prevAngle, e.angle, this.renderAlpha), k === K_MERGE ? Math.sin(t * 3 + e.seed) * 0.12 : 0);
      this.dummy.scale.set(e.scale * (1 + sq * 0.5), e.scale * (1 - sq * 0.5), e.scale * (1 + lungeStretch));
      this.dummy.updateMatrix();
      mesh.setMatrixAt(idx, this.dummy.matrix);

      if (e.hitFlash > 0) this.tmpColor.setRGB(2.6, 2.4, 2.2);
      else if (e.freezeTimer > 0) this.tmpColor.setRGB(0.55, 1.15, 1.65);
      else if (e.kind === K_RUNNER && this.runnerTelegraphVisible(e)) {
        const p = 1.2 + Math.sin(t * 40) * 0.5;
        this.tmpColor.setRGB(p, 0.75, 0.7);
      } else if (e.kind === K_BOMB && e.state === 1) {
        const freq = 12 + (2.65 - Math.max(0, e.timer)) * 14;
        const p = 1.05 + Math.sin(t * freq) * 0.55;
        this.tmpColor.setRGB(p * 1.25, p * 0.55, p * 0.55);
      } else if (e.kind === K_ROOTKIT && this.rootkitTelegraphVisible(e)) {
        const p = 1.15 + Math.sin(t * 28) * 0.3;
        this.tmpColor.setRGB(p * 1.1, p * 0.9, p * 1.35);
      } else if (e.champion) {
        this.tmpColor.setRGB(1.45, 1.2, 0.62);
      } else this.tmpColor.setRGB(1, 1, 1);
      mesh.setColorAt(idx, this.tmpColor);
    }
    for (let k = 0; k < 7; k++) {
      const mesh = this.enemyMeshes[k];
      mesh.count = counts[k];
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    // Boss rig
    if (this.bossActive && this.bossFinisherTimer <= 0) {
      this.bossRig.root.visible = true;
      this.bossRig.root.position.set(visBossX, 0, visBossZ);
      this.bossRig.body.rotation.y = visBossAngle;
      const stomp = Math.sin(t * 8);
      this.bossRig.legs[0].position.y = 0.7 + Math.max(0, stomp) * 0.28;
      this.bossRig.legs[1].position.y = 0.7 + Math.max(0, -stomp) * 0.28;
      this.bossRig.body.position.y = Math.abs(stomp) * 0.12;
      const windup = this.bossTelegraphVisible();
      const pulse = windup ? 1.15 + Math.sin(t * 36) * 0.25 : 1;
      this.bossRig.body.scale.set(pulse, 1 / pulse, pulse);
      this.bossRig.screenMat.color.setRGB(this.bossHitFlash > 0 ? 3 : 1, this.bossFreeze > 0 ? 1.6 : 1, this.bossFreeze > 0 ? 2 : 1);
      this.bossRig.ring.scale.setScalar(windup ? 1.2 + Math.sin(t * 20) * 0.2 : 1);
    } else {
      this.bossRig.root.visible = false;
    }

    // Player bullets (3 instanced visual families: keycaps, beams, orbs)
    let bc = 0;
    let bemc = 0;
    let obc = 0;
    for (let i = 0; i < this.bullets.length; i++) {
      const b = this.bullets[i];
      this.dummy.position.set(this.mix(b.prevX, b.x), b.style === 3 ? 1.25 : 1.05, this.mix(b.prevZ, b.z));
      if (b.style === 1 || b.style === 4) {
        this.dummy.rotation.set(0, Math.atan2(b.vx, b.vz), 0);
        if (b.style === 4) {
          if (b.isBranch) {
            this.dummy.scale.set(0.72, 0.7, 2.15);
            this.tmpColor.setRGB(0.35, 1.35, 1.15);
          } else if (this.isWeaponEvolutionActive('rail')) {
            this.dummy.scale.set(1.2, 1.05, 3.05);
            this.tmpColor.setRGB(1.35, 1.15, 0.35);
          } else {
            this.dummy.scale.set(1.05, 0.9, 2.7);
            this.tmpColor.setRGB(1.0, 0.74, 0.1);
          }
        } else if (this.isWeaponEvolutionActive('laser')) {
          this.dummy.scale.set(0.82, 0.9, 1.85);
          this.tmpColor.setRGB(0.72, 1.35, 1.55);
        } else {
          this.dummy.scale.set(0.65, 0.75, 1.5);
          this.tmpColor.setRGB(0.1, 0.95, 0.9);
        }
        this.dummy.updateMatrix();
        this.beamMesh.setMatrixAt(bemc, this.dummy.matrix);
        this.beamMesh.setColorAt(bemc++, this.tmpColor);
        continue;
      }
      if (b.style === 2 || b.style === 3) {
        this.dummy.rotation.set(t * 10, t * 8 + i, 0);
        if (b.style === 3) {
          this.dummy.scale.setScalar(1.9 + Math.sin(t * 18) * 0.18);
          this.tmpColor.setRGB(1.65, 0.25, 1.15);
        } else if (this.isWeaponEvolutionActive('plasma')) {
          this.dummy.scale.setScalar(1.22 + Math.sin(t * 16) * 0.08);
          this.tmpColor.setRGB(0.85, 1.55, 0.28);
        } else {
          this.dummy.scale.setScalar(1.05);
          this.tmpColor.setRGB(1.75, 0.85, 0.2);
        }
        this.dummy.updateMatrix();
        this.orbMesh.setMatrixAt(obc, this.dummy.matrix);
        this.orbMesh.setColorAt(obc++, this.tmpColor);
        continue;
      }
      this.dummy.rotation.set(t * 22 + b.spin, Math.atan2(b.vx, b.vz), 0, 'YXZ');
      if (b.isRocket) {
        this.dummy.scale.set(1.9, 1.9, 2.5);
        this.tmpColor.setRGB(1.4, 0.75, 0.25);
      } else if (b.fromDrone) {
        this.dummy.scale.set(0.62, 0.62, 1.35);
        this.tmpColor.setRGB(0.35, 1.4, 1.4);
      } else if (this.isWeaponEvolutionActive('macro')) {
        this.dummy.scale.set(1.48, 1.48, 1.72);
        this.tmpColor.setRGB(1.35, 1.45, 0.55);
      } else {
        this.dummy.scale.set(1.32, 1.32, 1.55);
        this.tmpColor.setRGB(1.05, 1.28, 0.78);
      }
      this.dummy.updateMatrix();
      this.bulletMesh.setMatrixAt(bc, this.dummy.matrix);
      this.bulletMesh.setColorAt(bc, this.tmpColor);
      bc++;
    }
    this.bulletMesh.count = bc;
    this.bulletMesh.instanceMatrix.needsUpdate = true;
    if (this.bulletMesh.instanceColor) this.bulletMesh.instanceColor.needsUpdate = true;
    this.beamMesh.count = bemc;
    this.beamMesh.instanceMatrix.needsUpdate = true;
    if (this.beamMesh.instanceColor) this.beamMesh.instanceColor.needsUpdate = true;
    this.orbMesh.count = obc;
    this.orbMesh.instanceMatrix.needsUpdate = true;
    if (this.orbMesh.instanceColor) this.orbMesh.instanceColor.needsUpdate = true;

    // Enemy bullets
    let ebc = 0;
    for (let i = 0; i < this.eBullets.length; i++) {
      const b = this.eBullets[i];
      this.dummy.position.set(this.mix(b.prevX, b.x), 1.05, this.mix(b.prevZ, b.z));
      this.dummy.rotation.set(t * 8, t * 6 + i, 0);
      this.dummy.scale.setScalar(1 + Math.sin(t * 16 + i) * 0.12);
      this.dummy.updateMatrix();
      this.enemyBulletMesh.setMatrixAt(ebc++, this.dummy.matrix);
    }
    this.enemyBulletMesh.count = ebc;
    this.enemyBulletMesh.instanceMatrix.needsUpdate = true;

    // Pickups
    let sc = 0;
    let cc = 0;
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      const blink = p.life < 3 && Math.floor(t * 10) % 2 === 0 ? 0.5 : 1;
      this.dummy.position.set(this.mix(p.prevX, p.x), 0.8 + Math.sin(t * 5 + i) * 0.22, this.mix(p.prevZ, p.z));
      this.dummy.rotation.set(0, t * 4 + i, 0);
      this.dummy.scale.setScalar(blink * (p.kind === 1 ? 1.25 : 1));
      this.dummy.updateMatrix();
      if (p.kind === 0) this.shardMesh.setMatrixAt(sc++, this.dummy.matrix);
      else this.coffeeMesh.setMatrixAt(cc++, this.dummy.matrix);
    }
    this.shardMesh.count = sc;
    this.coffeeMesh.count = cc;
    this.shardMesh.instanceMatrix.needsUpdate = true;
    this.coffeeMesh.instanceMatrix.needsUpdate = true;

    // Shadows
    let shc = 0;
    const shadowCap = MAX_ENEMIES + 8;
    const putShadow = (x: number, z: number, s: number) => {
      if (shc >= shadowCap) return;
      this.dummy.position.set(x, 0.03, z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(s, 1, s);
      this.dummy.updateMatrix();
      this.shadowMesh.setMatrixAt(shc++, this.dummy.matrix);
    };
    if (this.playerRig.root.visible) putShadow(visPx, visPz, 1.15);
    for (let i = 0; i < this.enemies.length; i++) putShadow(this.mix(this.enemies[i].prevX, this.enemies[i].x), this.mix(this.enemies[i].prevZ, this.enemies[i].z), this.enemies[i].scale * 1.1);
    if (this.bossActive && this.bossFinisherTimer <= 0) putShadow(visBossX, visBossZ, 2.8);
    this.shadowMesh.count = shc;
    this.shadowMesh.instanceMatrix.needsUpdate = true;

    // Particles
    let pc = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const lifeK = Math.max(0.05, p.life / p.maxLife);
      this.dummy.position.set(this.mix(p.prevX, p.x), this.mix(p.prevY, p.y), this.mix(p.prevZ, p.z));
      this.dummy.rotation.set(t * 12 + i, t * 9, 0);
      this.dummy.scale.setScalar(p.size * lifeK);
      this.dummy.updateMatrix();
      this.particleMesh.setMatrixAt(pc, this.dummy.matrix);
      this.tmpColor.setRGB(p.r, p.g, p.b);
      this.particleMesh.setColorAt(pc, this.tmpColor);
      pc++;
    }
    this.particleMesh.count = pc;
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;

    // Portals
    let portalC = 0;
    const portalColors = [0xff4b63, 0xffa928, 0xff3fb4, 0x33e6dc, 0xff2e4c];
    for (const p of this.portals) {
      if (!p.active || portalC >= 24) continue;
      const prog = 1 - p.timer / p.duration;
      const s = (p.kind === 99 ? 2.4 : 1) * (0.6 + prog * 0.8);
      this.dummy.position.set(p.x, 0.08, p.z);
      this.dummy.rotation.set(0, t * 4, 0);
      this.dummy.scale.setScalar(s);
      this.dummy.updateMatrix();
      this.portalRingMesh.setMatrixAt(portalC, this.dummy.matrix);
      this.portalCoreMesh.setMatrixAt(portalC, this.dummy.matrix);
      this.tmpColor.setHex(portalColors[p.kind === 99 ? 4 : p.kind]);
      this.portalRingMesh.setColorAt(portalC, this.tmpColor);
      this.portalCoreMesh.setColorAt(portalC, this.tmpColor);
      portalC++;
    }
    this.portalRingMesh.count = portalC;
    this.portalCoreMesh.count = portalC;
    this.portalRingMesh.instanceMatrix.needsUpdate = true;
    this.portalCoreMesh.instanceMatrix.needsUpdate = true;
    if (this.portalRingMesh.instanceColor) this.portalRingMesh.instanceColor.needsUpdate = true;
    if (this.portalCoreMesh.instanceColor) this.portalCoreMesh.instanceColor.needsUpdate = true;

    // Telegraph lanes for runners + boss charge
    let lc = 0;
    for (let i = 0; i < this.enemies.length && lc < 15; i++) {
      const e = this.enemies[i];
      if (e.kind === K_RUNNER && this.runnerTelegraphVisible(e)) {
        const dirX = e.state === 1 ? e.lx : (this.px - e.x);
        const dirZ = e.state === 1 ? e.lz : (this.pz - e.z);
        this.dummy.position.set(this.mix(e.prevX, e.x), 0.05, this.mix(e.prevZ, e.z));
        this.dummy.rotation.set(0, Math.atan2(dirX, dirZ), 0);
        this.dummy.scale.set(1.5, 1, 13);
        this.dummy.updateMatrix();
        this.laneMesh.setMatrixAt(lc++, this.dummy.matrix);
      }
    }
    if (this.bossActive && this.bossChargeTelegraphVisible() && lc < 16) {
      const chargeX = this.bossState === 'windupCharge' ? this.bossChargeX : (this.px - this.bossX);
      const chargeZ = this.bossState === 'windupCharge' ? this.bossChargeZ : (this.pz - this.bossZ);
      this.dummy.position.set(visBossX, 0.06, visBossZ);
      this.dummy.rotation.set(0, Math.atan2(chargeX, chargeZ), 0);
      this.dummy.scale.set(3.8, 1, 21);
      this.dummy.updateMatrix();
      this.laneMesh.setMatrixAt(lc++, this.dummy.matrix);
    }
    this.laneMesh.count = lc;
    this.laneMesh.instanceMatrix.needsUpdate = true;
    (this.laneMesh.material as THREE.MeshBasicMaterial).opacity = 0.26 + Math.sin(t * 24) * 0.1;

    // Ground hazard circles (thermal vents, bomb blasts, rootkit landing spots) + flame columns
    let hrc = 0;
    let jetc = 0;
    const putHazard = (x: number, z: number, radius: number, color: number, ringScale = 1) => {
      if (hrc >= 110) return;
      this.dummy.position.set(x, 0.07, z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(radius * ringScale, 1, radius * ringScale);
      this.dummy.updateMatrix();
      this.hazardRingMesh.setMatrixAt(hrc, this.dummy.matrix);
      this.hazardDiscMesh.setMatrixAt(hrc, this.dummy.matrix);
      this.tmpColor.setHex(color);
      this.hazardRingMesh.setColorAt(hrc, this.tmpColor);
      this.hazardDiscMesh.setColorAt(hrc, this.tmpColor);
      hrc++;
    };

    for (const v of this.vents) {
      if (!v.active) continue;
      if (v.state === 0) {
        const k = 1 - v.timer / v.duration;
        putHazard(v.x, v.z, v.radius, 0xffa928, 1);
        putHazard(v.x, v.z, v.radius * (0.25 + k * 0.75), 0xff6b00, 1);
      } else {
        putHazard(v.x, v.z, v.radius, 0xff6b00, 1);
        if (jetc < 12) {
          const k = v.timer / 2.1;
          this.dummy.position.set(v.x, 0.05, v.z);
          this.dummy.rotation.set(0, t * 5, 0);
          this.dummy.scale.set(v.radius * 0.85, 5.5 * Math.min(1, k * 3 + 0.35), v.radius * 0.85);
          this.dummy.updateMatrix();
          this.ventJetMesh.setMatrixAt(jetc, this.dummy.matrix);
          this.tmpColor.setRGB(0.85, 0.24, 0.03);
          this.ventJetMesh.setColorAt(jetc++, this.tmpColor);
        }
      }
    }
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.kind === K_BOMB && this.bombTelegraphVisible(e)) {
        const hx = this.mix(e.prevX, e.x);
        const hz = this.mix(e.prevZ, e.z);
        putHazard(hx, hz, 5.6, 0xff2e4c, 1);
        const p = e.state === 1 ? 1 - Math.max(0, e.timer) / 2.65 : 0.12;
        putHazard(hx, hz, 5.6 * (0.2 + p * 0.8), 0xff6b7a, 1);
      } else if (e.kind === K_ROOTKIT && this.rootkitTelegraphVisible(e)) {
        putHazard(e.lx, e.lz, 2.3, 0xc084fc, 1);
      }
    }
    this.hazardRingMesh.count = hrc;
    this.hazardDiscMesh.count = hrc;
    this.hazardRingMesh.instanceMatrix.needsUpdate = true;
    this.hazardDiscMesh.instanceMatrix.needsUpdate = true;
    if (this.hazardRingMesh.instanceColor) this.hazardRingMesh.instanceColor.needsUpdate = true;
    if (this.hazardDiscMesh.instanceColor) this.hazardDiscMesh.instanceColor.needsUpdate = true;
    this.ventJetMesh.count = jetc;
    this.ventJetMesh.instanceMatrix.needsUpdate = true;
    if (this.ventJetMesh.instanceColor) this.ventJetMesh.instanceColor.needsUpdate = true;

    let canaryC = 0;
    for (const zone of this.burningZones) {
      if (!zone.active || canaryC >= CANARY_ZONE_MAX) continue;
      const fade = Math.max(0.25, zone.life / zone.maxLife);
      const pulse = 1 + Math.sin(t * 9 + zone.spawnSeq) * 0.06;
      this.dummy.position.set(zone.x, 0.08, zone.z);
      this.dummy.rotation.set(0, t * 1.4 + zone.spawnSeq, 0);
      this.dummy.scale.set(zone.radius * pulse, 1, zone.radius * pulse);
      this.dummy.updateMatrix();
      this.canaryRingMesh.setMatrixAt(canaryC, this.dummy.matrix);
      this.canaryDiscMesh.setMatrixAt(canaryC, this.dummy.matrix);
      this.tmpColor.setHex(COLORS.canary);
      this.canaryRingMesh.setColorAt(canaryC, this.tmpColor);
      this.tmpColor.setHex(COLORS.canaryCore);
      this.canaryDiscMesh.setColorAt(canaryC, this.tmpColor);
      this.dummy.position.set(zone.x, 0.04, zone.z);
      this.dummy.rotation.set(0, -t * 3.2, 0);
      this.dummy.scale.set(zone.radius * 0.72, 1.6 + fade * 1.4, zone.radius * 0.72);
      this.dummy.updateMatrix();
      this.canaryFlameMesh.setMatrixAt(canaryC, this.dummy.matrix);
      this.tmpColor.setRGB(0.72, 1.35, 0.22);
      this.canaryFlameMesh.setColorAt(canaryC, this.tmpColor);
      canaryC++;
    }
    this.canaryRingMesh.count = canaryC;
    this.canaryDiscMesh.count = canaryC;
    this.canaryFlameMesh.count = canaryC;
    this.canaryRingMesh.instanceMatrix.needsUpdate = true;
    this.canaryDiscMesh.instanceMatrix.needsUpdate = true;
    this.canaryFlameMesh.instanceMatrix.needsUpdate = true;
    if (this.canaryRingMesh.instanceColor) this.canaryRingMesh.instanceColor.needsUpdate = true;
    if (this.canaryDiscMesh.instanceColor) this.canaryDiscMesh.instanceColor.needsUpdate = true;
    if (this.canaryFlameMesh.instanceColor) this.canaryFlameMesh.instanceColor.needsUpdate = true;

    this.syncIncidentVisuals(t);

    // Camera choreography
    const aspect = this.camera.aspect;
    let camX: number;
    let camY: number;
    let camZ: number;
    let lookX: number;
    let lookY: number;
    let lookZ: number;

    if (this._state === 'title') {
      const narrow = aspect < 1;
      camX = visPx + (narrow ? 5.5 : 10.5) + Math.sin(t * 0.2) * 1.2;
      camY = narrow ? 17.5 : 11.5;
      camZ = visPz + (narrow ? 21.5 : 14.5);
      lookX = narrow ? visPx + 0.5 : visPx - 5.5;
      lookY = narrow ? 0.4 : 1.2;
      lookZ = narrow ? visPz + 8.5 : visPz - 1.5;
    } else {
      const scale = aspect < 1 ? 1 + (1 - aspect) * 1.05 : aspect > 2 ? 0.92 : 1;
      const pullBack = this._state === 'gameover' || this._state === 'victory' ? 5 : 0;
      lookX = visPx + Math.sin(visAim) * 1.5;
      lookZ = visPz + Math.cos(visAim) * 1.5 - 1.2;
      lookY = 0.6;
      camX = lookX;
      camY = 23.5 * scale + pullBack;
      camZ = lookZ + 18.2 * scale + pullBack * 0.7;
    }

    if (!this.camBaseReady) {
      this.camBase.copy(this.camera.position);
      this.camBaseReady = true;
    }
    const follow = this._state === 'title' ? 1 : 1 - Math.exp(-8 * realDt);
    if (this._state !== 'paused') {
      this.camBase.x += (camX - this.camBase.x) * follow;
      this.camBase.y += (camY - this.camBase.y) * follow;
      this.camBase.z += (camZ - this.camBase.z) * follow;
    }
    this.camera.position.copy(this.camBase);
    if (this.camPunch > 0 && this._state !== 'paused') {
      const punch = this.camPunch / BOSS_CAM_PUNCH_SEC;
      this.camera.position.y -= 2.6 * punch;
      this.camera.position.z -= 1.9 * punch;
    }
    if (this.shake > 0 && this._state !== 'paused') {
      const s = this.shake * 0.6;
      this.camera.position.x += Math.sin(t * 61) * s;
      this.camera.position.y += Math.cos(t * 73) * s * 0.7;
      this.camera.position.z += Math.sin(t * 89) * s;
    }
    this.camera.lookAt(lookX, lookY, lookZ);
  }

  private drawOverlay(): void {
    const ctx = this.ctx2d;
    if (!ctx || !this.overlay) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const l of this.labels) {
      if (!l.active) continue;
      this.tmpVec.set(l.x, l.y, l.z).project(this.camera);
      if (this.tmpVec.z > 1 || this.tmpVec.z < -1) continue;
      const sx = (this.tmpVec.x * 0.5 + 0.5) * w;
      const sy = (-this.tmpVec.y * 0.5 + 0.5) * h;
      if (sx < -80 || sx > w + 80 || sy < -40 || sy > h + 40) continue;
      const alpha = Math.min(1, (l.life / l.maxLife) * 2.2);
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${l.size}px "JetBrains Mono", monospace`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(6, 14, 24, 0.88)';
      ctx.strokeText(l.text, sx, sy);
      ctx.fillStyle = l.color;
      ctx.fillText(l.text, sx, sy);
    }
    if (this._state === 'playing' || this._state === 'paused') {
      ctx.font = '800 22px "JetBrains Mono", monospace';
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.kind !== K_BOMB || e.state !== 1) continue;
        this.tmpVec.set(this.mix(e.prevX, e.x), 3.5, this.mix(e.prevZ, e.z)).project(this.camera);
        if (this.tmpVec.z < -1 || this.tmpVec.z > 1) continue;
        const sx = (this.tmpVec.x * 0.5 + 0.5) * w;
        const sy = (-this.tmpVec.y * 0.5 + 0.5) * h;
        const txt = Math.max(0, e.timer).toFixed(1);
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(10, 4, 8, 0.9)';
        ctx.strokeText(txt, sx, sy);
        ctx.fillStyle = '#ff4b63';
        ctx.fillText(txt, sx, sy);
      }
      if (this.pipelineNodeActive()) {
        this.tmpVec.set(this.incidentSpawnX, 3.35, this.incidentSpawnZ).project(this.camera);
        if (this.tmpVec.z >= -1 && this.tmpVec.z <= 1) {
          const sx = (this.tmpVec.x * 0.5 + 0.5) * w;
          const sy = (-this.tmpVec.y * 0.5 + 0.5) * h;
          const barW = 54;
          const barH = 7;
          const pct = this.pipelineMaxHp > 0 ? Math.max(0, Math.min(1, this.pipelineHp / this.pipelineMaxHp)) : 0;
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = 'rgba(6, 14, 24, 0.82)';
          ctx.fillRect(sx - barW / 2 - 1, sy - barH / 2 - 1, barW + 2, barH + 2);
          ctx.fillStyle = '#1b3344';
          ctx.fillRect(sx - barW / 2, sy - barH / 2, barW, barH);
          ctx.fillStyle = pct > 0.35 ? '#33e6dc' : '#ffd43b';
          ctx.fillRect(sx - barW / 2, sy - barH / 2, barW * pct, barH);
        }
      }
      this.drawIncidentDirectionIndicator(ctx, w, h);
      this.drawGateLabels(ctx, w, h);
    } else {
      this.hideIncidentIndicator();
    }
    ctx.globalAlpha = 1;

    // Arcade crosshair when manually aiming with mouse
    if (this._state === 'playing' && this.input.hasMouse && this.input.mouseDown && !this.isTouchDevice()) {
      const mx = this.input.mouseX;
      const my = this.input.mouseY;
      ctx.strokeStyle = '#c6ff3e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(mx, my, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.moveTo(mx + Math.cos(a) * 15, my + Math.sin(a) * 15);
        ctx.lineTo(mx + Math.cos(a) * 21, my + Math.sin(a) * 21);
      }
      ctx.stroke();
      ctx.fillStyle = '#ff4b63';
      ctx.beginPath();
      ctx.arc(mx, my, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private wrapOverlayLine(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    if (ctx.measureText(text).width <= maxWidth) return [text];
    const words = text.split(' ');
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (current && ctx.measureText(next).width > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
    return lines.length > 0 ? lines : [text];
  }

  private drawGateLabels(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    if (!this.gatePhase || this.gates.length === 0) return;
    const compact = w <= 420 || h <= 700;
    const titleSize = compact ? 11 : 15;
    const bodySize = compact ? 10 : 12;
    const lineH = compact ? 13 : 16;
    const padX = compact ? 7 : 10;
    const padY = compact ? 6 : 8;
    const maxLabelW = Math.min(compact ? 168 : 280, w * 0.46);
    type GateLabelLine = { text: string; kind: 'title' | 'effect' | 'price' };
    type GateLabelBox = {
      x: number;
      y: number;
      w: number;
      h: number;
      color: string;
      lines: GateLabelLine[];
    };
    const boxes: GateLabelBox[] = [];
    for (const gate of this.gates) {
      this.tmpVec.set(gate.x, 3.55, gate.z).project(this.camera);
      if (this.tmpVec.z > 1 || this.tmpVec.z < -1) continue;
      const sx = (this.tmpVec.x * 0.5 + 0.5) * w;
      const sy = (-this.tmpVec.y * 0.5 + 0.5) * h;
      const spec = getGate(gate.id);
      ctx.font = `800 ${titleSize}px "JetBrains Mono", monospace`;
      const titleLines = this.wrapOverlayLine(ctx, spec.name, maxLabelW - padX * 2);
      ctx.font = `700 ${bodySize}px "JetBrains Mono", monospace`;
      const effectLines = this.wrapOverlayLine(ctx, spec.shortEffect, maxLabelW - padX * 2);
      const priceLines = spec.price ? this.wrapOverlayLine(ctx, spec.price, maxLabelW - padX * 2) : [];
      const contentW = Math.max(
        ...titleLines.map((line) => {
          ctx.font = `800 ${titleSize}px "JetBrains Mono", monospace`;
          return ctx.measureText(line).width;
        }),
        ...effectLines.map((line) => {
          ctx.font = `700 ${bodySize}px "JetBrains Mono", monospace`;
          return ctx.measureText(line).width;
        }),
        ...priceLines.map((line) => ctx.measureText(line).width),
        48,
      );
      const boxW = Math.min(w - 24, contentW + padX * 2);
      const lines: GateLabelLine[] = [
        ...titleLines.map((text) => ({ text, kind: 'title' as const })),
        ...effectLines.map((text) => ({ text, kind: 'effect' as const })),
        ...priceLines.map((text) => ({ text, kind: 'price' as const })),
      ];
      const boxH = padY * 2 + lineH * lines.length;
      boxes.push({
        x: sx - boxW / 2,
        y: sy - boxH - (compact ? 8 : 12),
        w: boxW,
        h: boxH,
        color: spec.color,
        lines,
      });
    }
    const minX = 12;
    const maxX = w - 12;
    const minY = compact ? 108 : 78;
    const maxY = h - (compact ? 188 : 120);
    const separate = () => {
      if (boxes.length !== 2) return;
      const [a, b] = boxes[0].x <= boxes[1].x ? [boxes[0], boxes[1]] : [boxes[1], boxes[0]];
      const overlapX = a.x + a.w + 8 > b.x;
      const overlapY = !(a.y + a.h + 6 < b.y || b.y + b.h + 6 < a.y);
      if (!overlapX || !overlapY) return;
      a.x = Math.max(minX, a.x - 10);
      b.x = Math.min(maxX - b.w, b.x + 10);
      if (a.x + a.w + 8 > b.x) {
        a.y = Math.max(minY, a.y - (compact ? 12 : 16));
        b.y = Math.min(maxY - b.h, b.y + (compact ? 12 : 16));
      }
    };
    separate();
    for (const box of boxes) {
      box.x = Math.max(minX, Math.min(maxX - box.w, box.x));
      box.y = Math.max(minY, Math.min(maxY - box.h, box.y));
    }
    separate();
    for (const box of boxes) {
      box.x = Math.max(minX, Math.min(maxX - box.w, box.x));
      box.y = Math.max(minY, Math.min(maxY - box.h, box.y));
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const box of boxes) {
      const cx = box.x + box.w / 2;
      ctx.fillStyle = 'rgba(6, 14, 24, 0.9)';
      ctx.strokeStyle = box.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const r = 8;
      ctx.moveTo(box.x + r, box.y);
      ctx.arcTo(box.x + box.w, box.y, box.x + box.w, box.y + box.h, r);
      ctx.arcTo(box.x + box.w, box.y + box.h, box.x, box.y + box.h, r);
      ctx.arcTo(box.x, box.y + box.h, box.x, box.y, r);
      ctx.arcTo(box.x, box.y, box.x + box.w, box.y, r);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      let ty = box.y + padY + lineH / 2;
      for (const line of box.lines) {
        ctx.font = line.kind === 'title'
          ? `800 ${titleSize}px "JetBrains Mono", monospace`
          : `700 ${bodySize}px "JetBrains Mono", monospace`;
        ctx.fillStyle = line.kind === 'title' ? box.color : line.kind === 'price' ? '#ff4b63' : '#f3f7ec';
        ctx.fillText(line.text, cx, ty, box.w - padX * 2);
        ty += lineH;
      }
    }
  }

  private incidentHudTarget(): { x: number; z: number } | null {
    if (this.incidentPhase !== 'active' || !this.incidentType) return null;
    if (!shouldScheduleIncident(this.wave)) return null;
    if (this.incidentType === 'deploy') {
      let best: { x: number; z: number } | null = null;
      let bestD = Infinity;
      for (const art of this.incidentArtifacts) {
        if (art.collected) continue;
        const d = Math.hypot(this.px - art.x, this.pz - art.z);
        if (d < bestD) {
          bestD = d;
          best = art;
        }
      }
      return best;
    }
    return { x: this.incidentSpawnX, z: this.incidentSpawnZ };
  }

  private drawIncidentDirectionIndicator(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const target = this.incidentHudTarget();
    if (!target) {
      this.hideIncidentIndicator();
      return;
    }

    this.tmpVec.set(target.x, 1.4, target.z).project(this.camera);
    const behind = this.tmpVec.z > 1 || this.tmpVec.z < -1;
    let ndcX = this.tmpVec.x;
    let ndcY = this.tmpVec.y;
    if (this.tmpVec.z > 1) {
      ndcX = -ndcX;
      ndcY = -ndcY;
    }
    const sx = (ndcX * 0.5 + 0.5) * w;
    const sy = (-ndcY * 0.5 + 0.5) * h;
    this.incidentIndicator.targetX = sx;
    this.incidentIndicator.targetY = sy;

    const padX = 92;
    const padTop = h <= 700 || w <= 680 ? 188 : 156;
    const padBottom = w <= 820 ? 208 : 176;
    const clearlyInside =
      !behind &&
      sx >= padX &&
      sx <= w - padX &&
      sy >= padTop &&
      sy <= h - padBottom;
    this.incidentIndicator.targetOnScreen = clearlyInside;
    if (clearlyInside) {
      this.incidentIndicator.visible = false;
      return;
    }

    const cx = w * 0.5;
    const cy = h * 0.5;
    let dx = sx - cx;
    let dy = sy - cy;
    if (Math.hypot(dx, dy) < 0.001) {
      dx = 0;
      dy = -1;
    }
    const minX = 42;
    const maxX = w - 42;
    const minY = padTop - 6;
    const maxY = h - padBottom + 10;
    let t = Infinity;
    if (dx > 0) t = Math.min(t, (maxX - cx) / dx);
    else if (dx < 0) t = Math.min(t, (minX - cx) / dx);
    if (dy > 0) t = Math.min(t, (maxY - cy) / dy);
    else if (dy < 0) t = Math.min(t, (minY - cy) / dy);
    if (!Number.isFinite(t) || t <= 0) t = 1;
    const ix = cx + dx * t;
    const iy = cy + dy * t;
    const angle = Math.atan2(dy, dx);

    this.incidentIndicator.visible = true;
    this.incidentIndicator.x = ix;
    this.incidentIndicator.y = iy;
    this.incidentIndicator.angle = angle;

    ctx.save();
    ctx.translate(ix, iy);
    ctx.rotate(angle);
    ctx.globalAlpha = 0.98;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(6, 14, 24, 0.78)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-13, 14);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-13, -14);
    ctx.closePath();
    ctx.fillStyle = '#33e6dc';
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 2.8;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-18, 0, 4.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffa928';
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.loop.stop();
    this.input.dispose();
    this.audio.dispose();
    this.unsubResize();
    this.unsubVisibility();
    this.listeners.clear();

    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        geos.add(obj.geometry);
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of list) {
          mats.add(m);
          const mm = m as THREE.MeshStandardMaterial;
          if (mm.map) textures.add(mm.map);
          if (mm.emissiveMap) textures.add(mm.emissiveMap);
        }
      }
    });
    for (const t of textures) t.dispose();
    for (const m of mats) m.dispose();
    for (const g of geos) g.dispose();
    this.renderer.forceContextLoss();
    this.renderer.dispose();
    releasedCanvases.add(this.canvas);
  }
}