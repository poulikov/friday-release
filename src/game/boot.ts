import type { WeaponId } from './career';
import type { UpgradeKey } from './config';
import type { DealId } from './deals';
import type { EvolutionId } from './evolutions';
import { FridayGame } from './game';
import type { GradeId } from './grades';
import type { RoleId } from './roles';
import type { GateId, StageId } from './stages';

declare global {
  interface Window {
    __gameProbe?: () => { x: number; y: number; z: number };
    __GAME_READY__?: boolean;
    __gameDebug?: Record<string, unknown>;
    __fridayGame?: FridayGame | null;
  }
}

let current: FridayGame | null = null;

export function getGame(): FridayGame | null {
  return current;
}

export function startGame(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement | null = null): void {
  stopGame();
  window.__GAME_READY__ = false;
  current = new FridayGame(canvas, overlay);
  window.__fridayGame = current;
  window.__gameProbe = () => {
    const g = current;
    if (!g) return { x: 0, y: 0, z: 0 };
    const rootPos = (g as unknown as { playerRig: { root: { position: { x: number; y: number; z: number } } } }).playerRig.root.position;
    return { x: rootPos.x, y: rootPos.y, z: rootPos.z };
  };
  window.__gameDebug = {
    jumpToWave: (n: number) => current?.debugJumpToWave(n),
    jumpToLoopWave: (loop: number, localWave: number) => current?.debugJumpToLoopWave(loop, localWave),
    loop: () => current?.debugLoopSnapshot(),
    setStage: (id: StageId) => current?.debugSetStage(id),
    stage: () => current?.debugStageSnapshot(),
    startScanner: () => current?.debugStartScanner(),
    startSector: (index?: number) => current?.debugStartSector(index),
    startConveyor: () => current?.debugStartConveyor(),
    coverPositions: () => current?.debugCoverPositions(),
    gatePositions: () => current?.debugGatePositions(),
    openGatePhase: () => current?.debugOpenGatePhase(),
    enterGate: (id: GateId) => current?.debugEnterGate(id),
    gate: () => current?.debugGateSnapshot(),
    pointBlocksEnemyBullet: (x: number, z: number) => current?.debugPointBlocksEnemyBullet(x, z),
    busy: () => current?.debugBusyScene(),
    gameOver: () => current?.debugForceGameOver(),
    victory: () => current?.debugForceVictory(),
    unlockGrade: (id: GradeId | string) => current?.debugUnlockGrade(id),
    selectGrade: (id: GradeId | string) => current?.debugSelectGrade(id),
    grades: () => current?.debugGradeSnapshot(),
    recordGradeVictory: (id?: GradeId | string) => current?.debugRecordGradeVictory(id),
    unlockRole: (id: RoleId | string) => current?.debugUnlockRole(id),
    selectRole: (id: RoleId | string) => current?.debugSelectRole(id),
    role: () => current?.debugRoleSnapshot(),
    currentRole: () => current?.debugRoleSnapshot(),
    incident: () => current?.debugIncidentSnapshot(),
    setIncidentsAuto: (enabled: boolean) => current?.debugSetIncidentsAutoEnabled(enabled),
    scheduleIncident: (type?: 'service' | 'pipeline' | 'deploy') => current?.debugScheduleIncident(type),
    triggerIncident: (type?: 'service' | 'pipeline' | 'deploy') => current?.debugTriggerIncident(type),
    completeIncident: () => current?.debugCompleteIncident(),
    failIncident: () => current?.debugFailIncident(),
    clearWave: () => current?.debugClearWave(),
    setKillsInWave: (kills: number) => current?.debugSetKillsInWave(kills),
    activateVent: (x: number, z: number, radius?: number) => current?.debugActivateVent(x, z, radius),
    pickIncidentSpawn: () => current?.debugPickIncidentSpawn(),
    championCount: () => current?.debugChampionCount(),
    backToTitle: () => current?.backToTitle(),
    startRun: () => current?.startRun(),
    pickUpgrade: (index: number) => current?.pickUpgrade(index),
    pause: () => current?.togglePause(),
    setPlayerPos: (x: number, z: number) => current?.debugSetPlayerPos(x, z),
    clearEnemies: () => current?.debugClearEnemies(),
    clearPickups: () => current?.debugClearPickups(),
    spawnPickup: (kind: number, x: number, z: number, value?: number) => current?.debugSpawnPickup(kind, x, z, value),
    setHotfix: (value: number) => current?.debugSetHotfix(value),
    setHp: (hp: number, maxHp?: number) => current?.debugSetHp(hp, maxHp),
    setMagnet: (level: number) => current?.debugSetMagnet(level),
    setUpgradeLevel: (key: UpgradeKey, level: number) => current?.debugSetUpgradeLevel(key, level),
    applyUpgrade: (key: UpgradeKey) => current?.debugApplyUpgrade(key),
    unlockEvolution: (id: EvolutionId) => current?.debugUnlockEvolution(id),
    evolutions: () => current?.debugEvolutionSnapshot(),
    setTokenWallet: (count: number) => current?.debugSetTokenWallet(count),
    takeDeal: (id: DealId) => current?.debugTakeDeal(id),
    deals: () => current?.debugDealSnapshot(),
    openDealUpgrade: (id: DealId) => current?.debugOpenDealUpgrade(id),
    rerollUpgrades: () => current?.debugRerollUpgrades(),
    overheatCount: () => current?.debugActiveOverheatCount(),
    dashCharges: () => current?.debugDashCharges(),
    tryDash: () => current?.debugTryDash(),
    equipWeapon: (id: WeaponId) => current?.equipWeapon(id),
    continueEndless: () => current?.continueEndless(),
    lockFire: (locked: boolean) => current?.debugLockFire(locked),
    clearLastPlayerShotDamage: () => current?.debugClearLastPlayerShotDamage(),
    armSingleVolley: () => current?.debugArmSingleVolley(),
    unlockAllWeapons: () => current?.debugUnlockAllWeapons(),
    spawnEnemyAt: (kind: number, x: number, z: number) => current?.debugSpawnEnemyAt(kind, x, z),
    setEnemyHp: (index: number, hp: number) => current?.debugSetEnemyHp(index, hp),
    setEnemyPos: (index: number, x: number, z: number) => current?.debugSetEnemyPos(index, x, z),
    clearEnemyAnchors: () => current?.debugClearEnemyAnchors(),
    holdWaveSpawns: () => current?.debugHoldWaveSpawns(),
    stunEnemies: (duration?: number) => current?.debugStunEnemies(duration),
    openUpgradeSelection: (keys?: UpgradeKey[]) => current?.debugOpenUpgradeSelection(keys),
    combat: () => current?.debugCombatSnapshot(),
    boss: () => current?.debugBossSnapshot(),
    bossName: () => current?.debugBossName(),
    lastBossDamage: () => current?.debugLastBossDamage(),
    bossDpsBuffer: () => current?.debugBossDpsBuffer(),
    setBossHp: (hp: number, maxHp?: number) => current?.debugSetBossHp(hp, maxHp),
    setBossHpRatio: (ratio: number) => current?.debugSetBossHpRatio(ratio),
    skipBossIntro: () => current?.debugSkipBossIntro(),
    bossPresentation: () => current?.debugBossPresentation(),
    killBoss: () => current?.debugKillBoss(),
    damageBossVolley: (hitCount: number, hitDamage: number) => current?.debugDamageBossVolley(hitCount, hitDamage),
    hotfix: () => {
      const g = current as unknown as { hotfix: number; tryHotfix: () => void } | null;
      if (g) {
        g.hotfix = 100;
        g.tryHotfix();
      }
    },
  };
}

export function stopGame(): void {
  current?.dispose();
  current = null;
  window.__fridayGame = null;
}