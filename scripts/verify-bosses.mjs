/**
 * Runtime check for boss fights (#61 anti-oneshot + #62 intro/phases + #63 presentation):
 * intro invulnerability and minion pause, 66%/33% gates, phase patterns, volley falloff,
 * volley cap and DPS limit, boss names, HUD, pause freeze, reset, and 390×844 layout.
 *
 * Usage: npm run build && node scripts/verify-bosses.mjs
 * Headless by default (CI-safe). Set HEADED=1 to launch a visible browser.
 */
import { chromium } from "playwright";
import { createServer } from "node:http";
import { mkdir } from "node:fs/promises";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const DIST = existsSync(join(ROOT, "dist/public/index.html"))
  ? join(ROOT, "dist/public")
  : join(ROOT, "dist");
if (!existsSync(join(DIST, "index.html"))) {
  console.error("VERIFY BOSSES FAIL: no build output, run `npm run build` first");
  process.exit(1);
}

async function resolveShotDir() {
  const preferred = "/opt/cursor/artifacts";
  try {
    await mkdir(preferred, { recursive: true });
    return preferred;
  } catch {
    const fallback = join(ROOT, "verification-shots");
    await mkdir(fallback, { recursive: true });
    return fallback;
  }
}

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".wasm": "application/wasm" };
const server = createServer(async (req, res) => {
  try {
    const pathOnly = (req.url ?? "/").split("?")[0];
    const raw = pathOnly === "/" ? "/index.html" : pathOnly;
    let path;
    try { path = decodeURIComponent(raw); } catch { path = raw; }
    const file = resolve(DIST, "." + path);
    if (file !== DIST && !file.startsWith(DIST + sep)) { res.writeHead(403).end(); return; }
    const data = await readFile(file);
    res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});

let browser;
const fail = (msg) => {
  console.error("VERIFY BOSSES FAIL:", msg);
  server.close();
  process.exit(1);
};

const assert = (cond, msg) => { if (!cond) fail(msg); };
const nearly = (actual, expected, eps, msg) => {
  assert(Math.abs(actual - expected) <= eps, `${msg}: expected ${expected} ± ${eps}, got ${actual}`);
};

const BOSS_NAMES = {
  5: "Легаси-Монолит",
  10: "Король Техдолга",
  15: "Монолит Продакшна",
  20: "Техдолг Продакшна",
};
const PHASE2_LINE = "Откатываю релиз!";
const PHASE3_LINE = "Прод не остановить!";
const HIT_MUL = [1, 0.7, 0.5, 0.4];
const INTRO_SEC = 1.4;
const PHASE_SHIFT_SEC = 0.8;
const PHASE2_RATIO = 0.66;
const PHASE3_RATIO = 0.33;
const VOLLEY_CAP_RATIO = 0.07;
const DPS_PER_SEC_RATIO = 0.14;
const DPS_WINDOW_SEC = 3;
const DPS_OVERFLOW_MUL = 0.35;
const DAMAGE_FLOOR_RATIO = 0.3;
const PHASE2_PAUSE_MUL = 0.8;
const PHASE3_PAUSE_MUL = 0.65;
const K_NULL = 0;
const K_MERGE = 2;
const TANK_HP = 8000;

await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const headed = process.env.HEADED === "1" || process.env.HEADED === "true";
browser = await chromium.launch({
  headless: !headed,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const consoleErrors = [];
page.on("pageerror", (e) => consoleErrors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });

await page.goto(`http://127.0.0.1:${port}/?verify=1`, { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__GAME_READY__ === true, null, { timeout: 15000 });
await watchBossInvulnLabels();
await watchBossStates();
await page.evaluate(() => {
  window.__fridayGame.setQuality("low");
  window.__fridayGame.resetCareerProgress();
  window.__bossKeepAlive = true;
  window.__bossKeepAliveTimer = setInterval(() => {
    const g = window.__fridayGame;
    if (!g || !window.__bossKeepAlive) return;
    g.hitStop = 0;
    if (g.hp < 18) g.hp = g.maxHp;
    g.invuln = Math.max(g.invuln, 8);
  }, 150);
});

let fireLocked = true;
const debug = {
  boss: () => page.evaluate(() => window.__gameDebug.boss()),
  presentation: () => page.evaluate(() => window.__gameDebug.bossPresentation()),
  lastDamage: () => page.evaluate(() => window.__gameDebug.lastBossDamage()),
  dps: () => page.evaluate(() => window.__gameDebug.bossDpsBuffer()),
  combat: () => page.evaluate(() => window.__gameDebug.combat()),
  hud: () => page.evaluate(() => window.__fridayGame.snapshot()),
  deals: () => page.evaluate(() => window.__gameDebug.deals()),
  start: async () => {
    await page.evaluate(() => { window.__bossKeepAlive = true; });
    await page.evaluate(() => window.__gameDebug.startRun());
    await page.evaluate(() => window.__gameDebug.setIncidentsAuto(false));
    await page.evaluate(() => window.__gameDebug.unlockAllWeapons());
    await page.evaluate(() => window.__gameDebug.holdWaveSpawns());
    await page.evaluate(() => window.__gameDebug.clearEnemies());
    await page.evaluate(() => window.__gameDebug.clearPickups());
    await page.evaluate(() => window.__gameDebug.setPlayerPos(0, 0));
    if (fireLocked) await page.evaluate(() => window.__gameDebug.lockFire(true));
  },
  title: () => page.evaluate(() => window.__gameDebug.backToTitle()),
  jump: async (n, { holdSpawns = true, clearEnemies = true } = {}) => {
    await page.evaluate((wave) => window.__gameDebug.jumpToWave(wave), n);
    await page.evaluate(() => window.__gameDebug.setIncidentsAuto(false));
    await page.evaluate(() => window.__gameDebug.clearPickups());
    await page.evaluate(() => window.__gameDebug.setPlayerPos(0, 0));
    if (fireLocked) await page.evaluate(() => window.__gameDebug.lockFire(true));
    // holdWaveSpawns/clearEnemies deactivate portals, including the boss portal.
    if (n % 5 === 0) {
      await waitUntil(async () => {
        const snap = await page.evaluate(() => window.__gameDebug.boss());
        return snap && snap.active && snap.wave === n;
      }, 5000, `boss spawn on wave ${n}`);
    }
    if (holdSpawns) await page.evaluate(() => window.__gameDebug.holdWaveSpawns());
    if (clearEnemies) await page.evaluate(() => window.__gameDebug.clearEnemies());
  },
  pause: () => page.evaluate(() => window.__gameDebug.pause()),
  skipIntro: () => page.evaluate(() => window.__gameDebug.skipBossIntro()),
  setBossHp: (hp, maxHp) => page.evaluate(([h, m]) => window.__gameDebug.setBossHp(h, m), [hp, maxHp]),
  setBossHpRatio: (ratio) => page.evaluate((r) => window.__gameDebug.setBossHpRatio(r), ratio),
  damageVolley: (hitCount, hitDamage) => page.evaluate(([n, d]) => window.__gameDebug.damageBossVolley(n, d), [hitCount, hitDamage]),
  killBoss: () => page.evaluate(() => window.__gameDebug.killBoss()),
  setUpgrade: (key, level) => page.evaluate(([k, n]) => window.__gameDebug.setUpgradeLevel(k, n), [key, level]),
  equip: (id) => page.evaluate((weapon) => window.__gameDebug.equipWeapon(weapon), id),
  lockFire: async (locked) => {
    fireLocked = locked;
    await page.evaluate((on) => window.__gameDebug.lockFire(on), locked);
  },
  setPlayer: (x, z) => page.evaluate(([px, pz]) => window.__gameDebug.setPlayerPos(px, pz), [x, z]),
  spawn: (kind, x, z) => page.evaluate(([k, sx, sz]) => window.__gameDebug.spawnEnemyAt(k, sx, sz), [kind, x, z]),
  setEnemyHp: (index, hp) => page.evaluate(([i, n]) => window.__gameDebug.setEnemyHp(i, n), [index, hp]),
  setEnemyPos: (index, x, z) => page.evaluate(([i, x, z]) => window.__gameDebug.setEnemyPos(i, x, z), [index, x, z]),
  stun: (duration = 30) => page.evaluate((d) => window.__gameDebug.stunEnemies(d), duration),
  clearEnemies: () => page.evaluate(() => window.__gameDebug.clearEnemies()),
  holdSpawns: () => page.evaluate(() => window.__gameDebug.holdWaveSpawns()),
};

async function waitUntil(predicate, timeoutMs, label) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const result = await predicate();
    if (result) return result;
    await page.waitForTimeout(40);
  }
  const boss = await debug.boss().catch(() => null);
  const hud = await debug.hud().catch(() => null);
  fail(`timeout waiting for ${label}; boss=${JSON.stringify(boss)} hud=${JSON.stringify({
    state: hud?.state,
    wave: hud?.wave,
    bossActive: hud?.bossActive,
    bossName: hud?.bossName,
    banner: hud?.banner,
  })}`);
}

async function captureShot(name) {
  const dir = await resolveShotDir();
  await page.waitForTimeout(180);
  await page.screenshot({ path: join(dir, name), type: "png" });
}

async function waitForBoss(wave) {
  await waitUntil(async () => {
    const snap = await debug.boss();
    return snap && snap.active && snap.wave === wave;
  }, 5000, `boss spawn on wave ${wave}`);
  return debug.boss();
}

async function waitForIntroEnd() {
  await waitUntil(async () => {
    const snap = await debug.boss();
    return snap && snap.active && snap.intro === false && snap.introTimer <= 0;
  }, 8000, "boss intro finished");
}

async function waitForPhaseShiftEnd() {
  await waitUntil(async () => {
    const snap = await debug.boss();
    return snap && snap.active && snap.phaseShiftTimer <= 0 && snap.invulnerable === false;
  }, 8000, "boss phase shift finished");
}

async function prepareBossFight(wave, { skipIntro = true, holdSpawns = true } = {}) {
  await debug.start();
  await debug.jump(wave, { holdSpawns, clearEnemies: holdSpawns });
  const spawned = await waitForBoss(wave);
  if (skipIntro) {
    await debug.skipIntro();
    await waitForIntroEnd();
  }
  return spawned;
}

function expectedPause(wave, phase) {
  const base = Math.max(1.15, 2.15 - wave * 0.03);
  if (phase >= 3) return base * PHASE3_PAUSE_MUL;
  if (phase === 2) return base * PHASE2_PAUSE_MUL;
  return base;
}

function hitMul(index) {
  if (index <= 1) return HIT_MUL[0];
  if (index === 2) return HIT_MUL[1];
  if (index === 3) return HIT_MUL[2];
  return HIT_MUL[3];
}

function overflowX() {
  return page.evaluate(() => ({
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    bodyOverflowX: document.body.scrollWidth - document.body.clientWidth,
    viewport: window.innerWidth,
  }));
}

function rectsOverlap(a, b, pad = 1) {
  return !(a.right <= b.left + pad || b.right <= a.left + pad || a.bottom <= b.top + pad || b.bottom <= a.top + pad);
}

async function hudBoxes() {
  return page.evaluate(() => {
    const box = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    };
    return {
      bossBar: box("[data-boss-bar='true']"),
      bossLine: box("[data-boss-line='true']"),
      finisher: box("[data-boss-finisher-banner='true']"),
      vitals: box(".hud-vitals"),
      score: box(".hud-score-block"),
      wave: box(".hud-wave"),
      banner: box("[data-wave-banner='true']"),
    };
  });
}

async function waitForHud() {
  await page.waitForTimeout(140);
}

async function watchBossInvulnLabels() {
  await page.evaluate(() => {
    window.__seenBossInvulnLabels = window.__seenBossInvulnLabels ?? [];
    window.__seenBossLines = window.__seenBossLines ?? [];
    if (window.__bossInvulnWatch) return;
    window.__bossInvulnWatch = setInterval(() => {
      const label = document.querySelector("[data-boss-invuln-label='true']")?.textContent ?? null;
      if (label && !window.__seenBossInvulnLabels.includes(label)) window.__seenBossInvulnLabels.push(label);
      const line = document.querySelector("[data-boss-line='true']")?.textContent ?? null;
      if (line && !window.__seenBossLines.includes(line)) window.__seenBossLines.push(line);
    }, 16);
  });
}

async function waitForInvulnLabel(expected, timeoutMs = 1500) {
  await watchBossInvulnLabels();
  await waitUntil(async () => {
    const seen = await page.evaluate((wanted) => (window.__seenBossInvulnLabels ?? []).includes(wanted), expected);
    if (seen) return true;
    const label = await page.evaluate(() => document.querySelector("[data-boss-invuln-label='true']")?.textContent ?? null);
    return label === expected;
  }, timeoutMs, `boss invuln label ${expected}`);
}

async function placeAimTarget(x, z, kind = K_NULL) {
  await debug.clearEnemies();
  await debug.spawn(kind, x, z);
  await debug.setEnemyHp(0, TANK_HP);
  await debug.setEnemyPos(0, x, z);
  await debug.stun(30);
}

async function fireOneVolley() {
  return page.evaluate(async () => {
    const g = window.__fridayGame;
    const debugApi = window.__gameDebug;
    const shotsBefore = g.snapshot().stats.shotsFired;
    debugApi.armSingleVolley();
    const start = performance.now();
    while (g.snapshot().stats.shotsFired <= shotsBefore && performance.now() - start < 800) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    debugApi.lockFire(true);
    const fired = g.snapshot().stats.shotsFired - shotsBefore;
    const settleStart = performance.now();
    while (debugApi.combat().bulletCount > 0 && performance.now() - settleStart < 1800) {
      await new Promise((resolve) => setTimeout(resolve, 16));
    }
    const last = debugApi.lastBossDamage();
    return {
      fired,
      hitCount: last?.volleyHitIndex ?? 0,
      bulletDamage: last?.originalDamage ?? 0,
    };
  });
}

async function fireWeaponVolleyAtBoss(weaponId, multishot) {
  await debug.equip(weaponId);
  await debug.setUpgrade("multishot", multishot);
  const boss = await debug.boss();
  await debug.setBossHp(20000, 20000);
  await debug.setPlayer(boss.x, boss.z + 5.4);
  await placeAimTarget(boss.x, boss.z, weaponId === "rail" ? K_MERGE : K_NULL);
  const hpBefore = (await debug.boss()).hp;
  const volley = await fireOneVolley();
  fireLocked = true;
  await debug.clearEnemies();
  const after = await debug.boss();
  const last = await debug.lastDamage();
  const expectedShots = weaponId === "rail" ? Math.min(6, 2 + multishot) : Math.min(5, 1 + multishot);
  return { hpBefore, hpAfter: after.hp, lost: hpBefore - after.hp, volley, last, maxHp: after.maxHp, expectedShots };
}

async function fireWeaponVolleyAtEnemy(weaponId, multishot) {
  await debug.start();
  await debug.equip(weaponId);
  await debug.setUpgrade("multishot", multishot);
  await debug.setPlayer(0, 0);
  const kind = weaponId === "rail" ? K_MERGE : K_NULL;
  await placeAimTarget(0, 4.2, kind);
  const hpBefore = (await debug.combat()).enemies[0].hp;
  const volley = await fireOneVolley();
  fireLocked = true;
  const enemy = (await debug.combat()).enemies[0];
  const expectedShots = weaponId === "rail" ? Math.min(6, 2 + multishot) : Math.min(5, 1 + multishot);
  const shotDamage = weaponId === "rail" ? 82 : 21;
  return {
    hpBefore,
    hpAfter: enemy?.hp ?? 0,
    lost: hpBefore - (enemy?.hp ?? 0),
    volley,
    expectedShots,
    shotDamage,
  };
}

async function waitForIdlePause(wave, phase) {
  const expected = expectedPause(wave, phase);
  const snap = await waitUntil(async () => {
    const boss = await debug.boss();
    if (!boss?.active) return null;
    if (boss.state === "idle" && boss.cd > expected - 0.28 && boss.cd <= expected + 0.05) return boss;
    return null;
  }, 45000, `idle pause for phase ${phase}`);
  return snap;
}

async function watchBossStates() {
  await page.evaluate(() => {
    if (window.__bossStateWatch) return;
    window.__seenBossStates = [];
    window.__bossStateWatch = setInterval(() => {
      const state = window.__gameDebug?.boss?.()?.state;
      if (state && window.__seenBossStates[window.__seenBossStates.length - 1] !== state) {
        window.__seenBossStates.push(state);
      }
    }, 16);
  });
}

async function waitForBossState(state, timeoutMs = 45000) {
  await watchBossStates();
  await page.evaluate(() => { window.__seenBossStates = []; });
  return waitUntil(async () => {
    const boss = await debug.boss();
    if (boss?.state === state) return boss;
    const seen = await page.evaluate((wanted) => (window.__seenBossStates ?? []).includes(wanted), state);
    return seen ? (boss ?? { state }) : null;
  }, timeoutMs, `boss state ${state}`);
}

// --- Intro: invulnerability, no new minions, then damage lands ---
await debug.start();
await watchBossInvulnLabels();
await debug.jump(5, { holdSpawns: false, clearEnemies: false });
let boss = await debug.boss();
assert(boss.active && boss.intro === true, `boss should spawn into intro, got ${JSON.stringify(boss)}`);
assert(boss.invulnerable === true, "boss should be invulnerable during intro");
assert(boss.introTimer > 0 && boss.introTimer <= INTRO_SEC + 0.05, `intro timer should still be inside the ${INTRO_SEC}s window, got ${boss.introTimer}`);
const introGameStart = boss.gameTime;
const introRemaining = boss.introTimer;
assert(boss.name === BOSS_NAMES[5], `wave 5 boss name should be ${BOSS_NAMES[5]}, got ${boss.name}`);
const introHp = boss.hp;
const introEnemies = boss.enemyCount;
const introPending = boss.pendingPortals;
const introVolley = await debug.damageVolley(4, 80);
assert(introVolley && introVolley.hits.every((hit) => hit.finalDamage === 0), `intro volley must deal 0 damage, got ${JSON.stringify(introVolley)}`);
boss = await debug.boss();
assert(boss.hp === introHp, `intro volley must not reduce HP, before=${introHp} after=${boss.hp}`);
assert(boss.intro === true, `boss should still be in intro after the opening volley, timer=${boss.introTimer}`);
assert(boss.enemyCount === introEnemies, `intro must not release new minions, before=${introEnemies} after=${boss.enemyCount}`);
assert(boss.pendingPortals === introPending, `intro must freeze pending minion portals, before=${introPending} after=${boss.pendingPortals}`);
await waitForInvulnLabel("ВЫХОДИТ", 2500);
assert((await page.locator("[data-boss-bar='true']").count()) === 1, "boss HP bar should be visible during intro");
assert((await page.locator("[data-boss-tick='66']").count()) === 1, "boss bar should mark the 66% phase");
assert((await page.locator("[data-boss-tick='33']").count()) === 1, "boss bar should mark the 33% phase");
await waitForIntroEnd();
const introElapsed = (await debug.boss()).gameTime - introGameStart;
assert(introElapsed > introRemaining - 0.25, `intro ended too early: remaining ${introRemaining.toFixed(2)}s, elapsed=${introElapsed.toFixed(2)}s`);
boss = await debug.boss();
assert(boss.invulnerable === false, "boss should become vulnerable after intro");
const afterIntro = await debug.damageVolley(1, 24);
assert(afterIntro && afterIntro.last.finalDamage > 0, `boss should take damage after intro, got ${JSON.stringify(afterIntro)}`);
assert(afterIntro.hp < introHp, `boss HP should drop after intro, hp=${afterIntro.hp}`);
await waitUntil(async () => (await debug.boss()).enemyCount > introEnemies, 8000, "minions after intro");

// --- Pause freezes intro timer ---
await debug.start();
await debug.jump(5);
boss = await waitForBoss(5);
assert(boss.intro === true, "setup: intro before pause");
await debug.pause();
await waitUntil(async () => (await debug.deals()).state === "paused", 2000, "pause during intro");
const pausedIntro = (await debug.boss()).introTimer;
await page.waitForTimeout(900);
assert(Math.abs((await debug.boss()).introTimer - pausedIntro) < 0.001, `paused intro timer moved from ${pausedIntro} to ${(await debug.boss()).introTimer}`);
assert((await debug.boss()).intro === true, "intro should remain active while paused");
await debug.pause();
await waitUntil(async () => (await debug.deals()).state === "playing", 2000, "resume after intro pause");
await waitUntil(async () => {
  const snap = await debug.boss();
  return snap.introTimer < pausedIntro - 0.15 || snap.intro === false;
}, 2500, "intro timer should resume after pause");

// --- Names on waves 5 / 10 / 15 / 20 and forecast ---
for (const wave of [5, 10, 15, 20]) {
  await prepareBossFight(wave);
  boss = await debug.boss();
  const hud = await debug.hud();
  assert(boss.name === BOSS_NAMES[wave], `wave ${wave} boss name should be ${BOSS_NAMES[wave]}, got ${boss.name}`);
  assert(hud.bossName === BOSS_NAMES[wave], `HUD boss name mismatch on wave ${wave}: ${hud.bossName}`);
  await waitForHud();
  const label = await page.evaluate(() => document.querySelector("[data-boss-bar='true'] .boss-bar-label span")?.textContent ?? null);
  assert(label === BOSS_NAMES[wave], `DOM boss name mismatch on wave ${wave}: ${label}`);
}
await debug.start();
await debug.jump(4);
assert((await debug.boss()).nextWaveThreats.some((item) => item.text.includes(BOSS_NAMES[5])), `wave 4 forecast should name ${BOSS_NAMES[5]}`);
await debug.jump(9);
assert((await debug.boss()).nextWaveThreats.some((item) => item.text.includes(BOSS_NAMES[10])), `wave 9 forecast should name ${BOSS_NAMES[10]}`);
await debug.jump(14);
assert((await debug.boss()).nextWaveThreats.some((item) => item.text.includes(BOSS_NAMES[15])), `wave 14 forecast should name ${BOSS_NAMES[15]}`);
await debug.jump(19);
assert((await debug.boss()).nextWaveThreats.some((item) => item.text.includes(BOSS_NAMES[20])), `wave 19 forecast should name ${BOSS_NAMES[20]}`);

// --- Phase gates 66% / 33%, no skip, no kill through a gate ---
await prepareBossFight(5);
boss = await debug.boss();
const maxHp = boss.maxHp;
await debug.setBossHp(maxHp * 0.70, maxHp);
const skipHit = await debug.damageVolley(1, maxHp);
boss = await debug.boss();
nearly(boss.hp, maxHp * PHASE2_RATIO, 0.05, "one big hit must stop HP at 66%");
assert(boss.phase === 2, `crossing 66% should enter phase 2, got ${boss.phase}`);
assert(boss.invulnerable === true, "phase shift should make the boss invulnerable");
assert(boss.phaseShiftTimer > 0 && boss.phaseShiftTimer <= PHASE_SHIFT_SEC + 0.05, `phase shift should last about ${PHASE_SHIFT_SEC}s, got ${boss.phaseShiftTimer}`);
assert(boss.hp > 0, "one big hit must not kill the boss through the 66% gate");
assert(skipHit && skipHit.hp === boss.hp, "debug volley result should match live boss HP");
const gatedHp = boss.hp;
const gatedVolley = await debug.damageVolley(3, 90);
assert(gatedVolley && gatedVolley.hits.every((hit) => hit.finalDamage === 0), `phase-shift volley must deal 0, got ${JSON.stringify(gatedVolley)}`);
assert((await debug.boss()).hp === gatedHp, "phase-shift invulnerability must keep HP at the gate");
await waitForInvulnLabel("СМЕНА ФАЗЫ");
await waitUntil(async () => {
  const seen = await page.evaluate((wanted) => (window.__seenBossLines ?? []).includes(wanted), PHASE2_LINE);
  if (seen) return true;
  return page.evaluate(() => document.querySelector("[data-boss-line='true']")?.textContent ?? null) === PHASE2_LINE;
}, 2500, "phase 2 line");
assert((await page.evaluate(() => document.querySelector("[data-boss-phase-label='true']")?.textContent ?? null)) === "Фаза 2/3", "HUD should show phase 2");

await debug.pause();
await waitUntil(async () => (await debug.deals()).state === "paused", 2000, "pause during phase shift");
const pausedShift = (await debug.boss()).phaseShiftTimer;
const pausedLine = (await debug.presentation()).line;
await page.waitForTimeout(900);
assert(Math.abs((await debug.boss()).phaseShiftTimer - pausedShift) < 0.001, `paused phase-shift timer moved from ${pausedShift} to ${(await debug.boss()).phaseShiftTimer}`);
assert((await debug.presentation()).line === pausedLine, "phase line should stay while paused");
await debug.pause();
await waitUntil(async () => (await debug.deals()).state === "playing", 2000, "resume after phase-shift pause");
await waitForPhaseShiftEnd();

await debug.setBossHp(maxHp * 0.40, maxHp);
await debug.damageVolley(1, maxHp);
boss = await debug.boss();
nearly(boss.hp, maxHp * PHASE3_RATIO, 0.05, "one big hit must stop HP at 33%");
assert(boss.phase === 3, `crossing 33% should enter phase 3, got ${boss.phase}`);
assert(boss.invulnerable === true, "second phase shift should make the boss invulnerable");
assert(boss.hp > 0, "one big hit must not kill the boss through the 33% gate");
await waitForHud();
await waitUntil(async () => page.evaluate((wanted) => (window.__seenBossLines ?? []).includes(wanted) || document.querySelector("[data-boss-line='true']")?.textContent === wanted, PHASE3_LINE), 4000, "phase 3 line");
assert((await page.evaluate(() => document.querySelector("[data-boss-phase-label='true']")?.textContent ?? null)) === "Фаза 3/3", "HUD should show phase 3");
await waitForPhaseShiftEnd();
await debug.setBossHp(maxHp * 0.20, maxHp);
await debug.damageVolley(1, maxHp);
await waitUntil(async () => (await debug.presentation()).finisher === true, 6000, "finisher after lethal phase-3 hit");

// --- Phase patterns: pause and attack set ---
await prepareBossFight(5);
const phase1Idle = await waitForIdlePause(5, 1);
nearly(phase1Idle.cd, expectedPause(5, 1), 0.35, "phase 1 attack pause");
await waitForBossState("windupRing");
await waitUntil(async () => {
  const snap = await debug.boss();
  return snap.state === "recover" || snap.state === "idle";
}, 2500, "phase 1 single ring finished");
assert((await debug.boss()).state !== "windupRing2", "phase 1 must not fire a second ring");

await debug.setBossHpRatio(PHASE2_RATIO);
await waitForPhaseShiftEnd();
const phase2Idle = await waitForIdlePause(5, 2);
nearly(phase2Idle.cd, expectedPause(5, 2), 0.35, "phase 2 attack pause");
assert(phase2Idle.cd < phase1Idle.cd - 0.2, `phase 2 pause should be shorter than phase 1, p1=${phase1Idle.cd} p2=${phase2Idle.cd}`);
await waitForBossState("windupRing", 45000);
await waitForBossState("windupRing2", 8000);

await prepareBossFight(5);
await debug.setBossHpRatio(PHASE2_RATIO);
await waitForPhaseShiftEnd();
await debug.setBossHpRatio(PHASE3_RATIO);
await waitForPhaseShiftEnd();
const phase3Idle = await waitForIdlePause(5, 3);
nearly(phase3Idle.cd, expectedPause(5, 3), 0.35, "phase 3 attack pause");
await waitForBossState("windupRing");
await waitUntil(async () => (await debug.boss()).state === "recover" || (await debug.boss()).state === "idle", 8000, "phase 3 first attack recover");
await waitForBossState("windupCharge", 20000);
await waitForBossState("charge", 8000);
await waitUntil(async () => (await debug.boss()).state !== "charge", 8000, "phase 3 first charge finished");
await waitForBossState("windupCharge", 20000);
await waitForBossState("charge", 8000);
await waitUntil(async () => {
  const snap = await debug.boss();
  return snap.state === "recover" || snap.state === "idle";
}, 8000, "phase 3 charge sequence finished");
await waitForBossState("summon", 12000);
await waitUntil(async () => {
  const snap = await debug.boss();
  return snap.state === "recover" && (snap.pendingPortals + snap.enemyCount) >= 7;
}, 8000, "phase 3 summon portals");
boss = await debug.boss();
assert(boss.pendingPortals + boss.enemyCount >= 7, `phase 3 summon should add 2 extra minions (7 total on wave 5), got portals=${boss.pendingPortals} enemies=${boss.enemyCount}`);

await prepareBossFight(5);
await waitForBossState("summon", 45000);
await waitUntil(async () => {
  const snap = await debug.boss();
  return snap.state === "recover" && (snap.pendingPortals + snap.enemyCount) >= 5;
}, 2500, "phase 1 summon portals");
boss = await debug.boss();
const phase1Summon = boss.pendingPortals + boss.enemyCount;
assert(phase1Summon >= 5 && phase1Summon < 7, `phase 1 summon should stay at 5 minions on wave 5, got ${phase1Summon}`);

// --- Diminishing returns: debug volley plus real macro / rail Full Volley ---
await page.evaluate(() => window.__fridayGame.resetCareerProgress());
await prepareBossFight(5);
await debug.setBossHp(20000, 20000);
const falloff = await debug.damageVolley(4, 20);
assert(falloff && falloff.hits.length === 4, `expected 4 volley hits, got ${JSON.stringify(falloff)}`);
for (let i = 0; i < 4; i++) {
  const hit = falloff.hits[i];
  nearly(hit.diminishingMul, hitMul(i + 1), 0.001, `debug volley hit ${i + 1} multiplier`);
  nearly(hit.finalDamage, 20 * hitMul(i + 1), 0.05, `debug volley hit ${i + 1} damage`);
  assert(hit.volleyCapTriggered === false && hit.dpsLimitTriggered === false, `small debug volley should not trip cap/DPS, hit=${JSON.stringify(hit)}`);
}

await prepareBossFight(5);
const macroBoss = await fireWeaponVolleyAtBoss("macro", 3);
assert(macroBoss.volley.fired === 1, `macro should fire exactly one volley, got ${JSON.stringify(macroBoss.volley)}`);
assert(macroBoss.last && macroBoss.last.volleyHitIndex >= 4, `macro volley should register at least 4 boss hits, last=${JSON.stringify(macroBoss.last)}`);
nearly(macroBoss.last.diminishingMul, 0.4, 0.001, "macro 4th+ hit multiplier");
const macroFull = macroBoss.last.volleyHitIndex * macroBoss.last.originalDamage;
assert(macroBoss.lost < macroFull - 0.5, `macro volley on boss should deal less than full hits, lost=${macroBoss.lost} full=${macroFull}`);
assert(macroBoss.lost > macroBoss.last.originalDamage, `macro volley should still land multiple hits, lost=${macroBoss.lost}`);

await prepareBossFight(5);
const railBoss = await fireWeaponVolleyAtBoss("rail", 4);
assert(railBoss.volley.fired === 1, `rail should fire exactly one volley, got ${JSON.stringify(railBoss.volley)}`);
assert(railBoss.last && railBoss.last.volleyHitIndex >= 4, `rail volley should register at least 4 boss hits, last=${JSON.stringify(railBoss.last)}`);
nearly(railBoss.last.diminishingMul, 0.4, 0.001, "rail 4th+ hit multiplier");
const railFull = railBoss.last.volleyHitIndex * railBoss.last.originalDamage;
assert(railBoss.lost < railFull - 0.5, `rail volley on boss should deal less than full hits, lost=${railBoss.lost} full=${railFull}`);

const macroEnemy = await fireWeaponVolleyAtEnemy("macro", 3);
assert(macroEnemy.volley.fired === 1, `macro enemy test should fire one volley, got ${JSON.stringify(macroEnemy.volley)}`);
nearly(macroEnemy.lost, macroEnemy.expectedShots * macroEnemy.shotDamage, 0.6, "macro volley on a regular enemy deals full damage per hit");

const railEnemy = await fireWeaponVolleyAtEnemy("rail", 4);
assert(railEnemy.volley.fired === 1, `rail enemy test should fire one volley, got ${JSON.stringify(railEnemy.volley)}`);
assert(railEnemy.lost + 1e-6 >= railEnemy.expectedShots * railEnemy.shotDamage, `rail volley should land at least ${railEnemy.expectedShots} full hits, lost=${railEnemy.lost}`);
nearly(railEnemy.lost / railEnemy.shotDamage, Math.round(railEnemy.lost / railEnemy.shotDamage), 0.02, "rail volley on a regular enemy deals full undiminished damage per hit");

// --- Volley cap, DPS limit, 30% floor, weak single hit ---
await prepareBossFight(5);
await debug.setBossHp(1000, 1000);
const cap = 1000 * VOLLEY_CAP_RATIO;
const capped = await debug.damageVolley(1, 100);
assert(capped && capped.last.volleyCapTriggered === true, `100 damage on 1000 HP should trip the 7% cap, got ${JSON.stringify(capped)}`);
nearly(capped.last.finalDamage, cap, 0.05, "capped hit damage");
nearly(capped.hp, 1000 - cap, 0.05, "HP after capped hit");

await prepareBossFight(5);
await debug.setBossHp(1000, 1000);
const floored = await debug.damageVolley(1, 400);
assert(floored && floored.last.volleyCapTriggered === true, "huge hit should trip the volley cap");
nearly(floored.last.finalDamage, 400 * DAMAGE_FLOOR_RATIO, 0.05, "30% floor should beat the 7% cap");
assert(floored.last.finalDamage > cap, `floor damage should exceed the 7% cap, got ${floored.last.finalDamage}`);

await prepareBossFight(5);
await debug.setBossHp(1000, 1000);
const multiCap = await debug.damageVolley(4, 40);
assert(multiCap && multiCap.hits.length === 4, "setup: 4-hit cap volley");
const multiTotal = multiCap.hits.reduce((sum, hit) => sum + hit.finalDamage, 0);
assert(multiCap.hits.some((hit) => hit.volleyCapTriggered), `multi-hit volley should trip the cap, hits=${JSON.stringify(multiCap.hits)}`);
for (const hit of multiCap.hits) {
  assert(hit.finalDamage + 1e-6 >= hit.originalDamage * DAMAGE_FLOOR_RATIO, `each capped hit must keep the 30% floor, hit=${JSON.stringify(hit)}`);
}
assert(multiTotal > cap, `floor can push a volley above 7% max HP, total=${multiTotal} cap=${cap}`);

await prepareBossFight(5);
await debug.setBossHp(10000, 10000);
const weak = await debug.damageVolley(1, 12);
assert(weak && weak.last.finalDamage === 12, `weak single hit should pass in full, got ${JSON.stringify(weak)}`);
assert(weak.last.volleyCapTriggered === false && weak.last.dpsLimitTriggered === false, "weak hit must not trip cap or DPS");

await prepareBossFight(5);
await debug.setBossHp(10000, 10000);
const threshold = 10000 * DPS_PER_SEC_RATIO * DPS_WINDOW_SEC;
const dpsFill = await page.evaluate(() => {
  const hits = [];
  for (let i = 0; i < 7; i++) {
    window.__gameDebug.setBossHp(10000, 10000);
    hits.push(window.__gameDebug.damageBossVolley(1, 600));
  }
  return hits;
});
let dpsSum = 0;
for (let i = 0; i < 7; i++) {
  const hit = dpsFill[i];
  assert(hit && hit.last.dpsLimitTriggered === false, `hit ${i + 1} should stay under the DPS threshold, got ${JSON.stringify(hit)}`);
  nearly(hit.last.finalDamage, 600, 0.05, `uncapped DPS hit ${i + 1}`);
  dpsSum += hit.last.finalDamage;
}
nearly(dpsSum, threshold, 0.2, "seven 600-damage hits should fill the 3s DPS window");
const overflow = await page.evaluate(() => {
  window.__gameDebug.setBossHp(10000, 10000);
  return window.__gameDebug.damageBossVolley(1, 600);
});
assert(overflow && overflow.last.dpsLimitTriggered === true, `hit above the DPS window should trip the limiter, got ${JSON.stringify(overflow)}`);
nearly(overflow.last.finalDamage, 600 * DPS_OVERFLOW_MUL, 0.08, "overflow DPS damage is counted at 35%");
assert(overflow.last.finalDamage + 1e-6 >= 600 * DAMAGE_FLOOR_RATIO, "DPS overflow must stay at or above the 30% floor");
assert(overflow.last.finalDamage < 600, "DPS overflow must reduce the original hit");

await prepareBossFight(5);
const floorOverflow = await page.evaluate(() => {
  for (let i = 0; i < 7; i++) {
    window.__gameDebug.setBossHp(10000, 10000);
    window.__gameDebug.damageBossVolley(1, 600);
  }
  window.__gameDebug.setBossHp(10000, 10000);
  return window.__gameDebug.damageBossVolley(4, 50);
});
assert(floorOverflow && floorOverflow.hits.length === 4, `setup: DPS floor volley, got ${JSON.stringify(floorOverflow)}`);
assert(floorOverflow.hits.every((hit) => hit.dpsLimitTriggered), `filled DPS window should limit every follow-up hit, hits=${JSON.stringify(floorOverflow.hits)}`);
assert(floorOverflow.hits.some((hit) => Math.abs(hit.finalDamage - hit.originalDamage * DAMAGE_FLOOR_RATIO) < 0.08), `later diminished DPS hits should land on the 30% floor, hits=${JSON.stringify(floorOverflow.hits)}`);
for (const hit of floorOverflow.hits) {
  assert(hit.finalDamage + 1e-6 >= hit.originalDamage * DAMAGE_FLOOR_RATIO, `DPS overflow cannot go below 30% of the original hit, hit=${JSON.stringify(hit)}`);
}

// --- Finisher banner before the wave closes ---
await prepareBossFight(5);
await debug.killBoss();
await waitUntil(async () => (await debug.presentation()).finisher === true, 6000, "finisher start");
assert((await debug.hud()).bossFinisher === true, "HUD snapshot should report the finisher");
assert((await debug.deals()).state === "playing", "wave must stay open during the finisher");
let presentation = await debug.presentation();
assert(presentation.bannerTitle === "БОСС ПОВЕРЖЕН", `finisher banner should be БОСС ПОВЕРЖЕН, got ${presentation.bannerTitle}`);
await waitForHud();
assert((await page.evaluate(() => document.querySelector("[data-boss-finisher-banner='true'] .wave-banner-title")?.textContent ?? null)) === "БОСС ПОВЕРЖЕН" || (await debug.deals()).state !== "playing", "DOM finisher banner missing");
await captureShot("boss_finisher_desktop.png");
await waitUntil(async () => (await debug.deals()).state === "upgrade", 8000, "upgrade after wave 5 finisher");
assert((await debug.boss()).active === false, "boss should despawn after the finisher");
assert((await page.locator("[data-boss-bar='true']").count()) === 0, "boss bar should hide after the wave closes");

await prepareBossFight(10);
await debug.killBoss();
await waitUntil(async () => (await debug.presentation()).bannerTitle === "БОСС ПОВЕРЖЕН", 6000, "wave 10 finisher banner");
assert((await debug.deals()).state === "playing", "wave 10 must stay open during the finisher");
await waitUntil(async () => (await debug.deals()).state === "upgrade", 8000, "upgrade after wave 10 finisher");

await prepareBossFight(20);
await debug.killBoss();
await waitUntil(async () => (await debug.presentation()).bannerTitle === "БОСС ПОВЕРЖЕН", 6000, "wave 20 finisher banner");
assert((await debug.deals()).state === "playing", "wave 20 must stay open during the finisher");
await waitUntil(async () => (await debug.deals()).state === "victory", 8000, "victory after wave 20 finisher");

// --- Restart and menu reset ---
await prepareBossFight(5);
await debug.setBossHpRatio(PHASE2_RATIO);
await waitForHud();
assert((await debug.boss()).phase === 2, "setup: phase 2 before restart");
assert((await page.locator("[data-boss-bar='true']").count()) === 1, "setup: boss bar before restart");
await debug.start();
boss = await debug.boss();
presentation = await debug.presentation();
assert(boss.active === false && boss.phase === 0, `restart should clear boss state, got ${JSON.stringify(boss)}`);
assert(presentation.barVisible === false && presentation.line == null && presentation.finisher === false, `restart should clear presentation, got ${JSON.stringify(presentation)}`);
assert((await debug.dps()).sum === 0 && (await debug.dps()).volleyCount === 0, "restart should clear DPS buffer and volley counters");
assert((await page.locator("[data-boss-bar='true']").count()) === 0, "restart should hide the boss bar");
assert((await page.locator("[data-boss-line='true']").count()) === 0, "restart should hide phase lines");

await prepareBossFight(10);
await debug.killBoss();
await waitUntil(async () => (await debug.presentation()).finisher === true, 6000, "finisher before menu");
await debug.title();
boss = await debug.boss();
presentation = await debug.presentation();
assert(boss.active === false && presentation.finisher === false && presentation.line == null, `menu exit should clear boss presentation, got ${JSON.stringify({ boss, presentation })}`);
assert((await page.locator("[data-boss-bar='true']").count()) === 0, "menu exit should hide the boss bar");
assert((await page.locator("[data-boss-finisher-banner='true']").count()) === 0, "menu exit should hide the finisher banner");
assert((await debug.hud()).state === "title", "menu exit should return to title");

// --- Narrow 390×844 layout ---
await debug.start();
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(250);
await debug.jump(5);
boss = await waitForBoss(5);
await waitForHud();
let mobile = await overflowX();
assert(mobile.overflowX <= 1 && mobile.bodyOverflowX <= 1, `mobile boss HUD must not overflow horizontally, ${JSON.stringify(mobile)}`);
let boxes = await hudBoxes();
assert(boxes.bossBar && boxes.bossBar.width > 0, "mobile should show the boss HP bar");
assert(boxes.bossBar.left >= -1 && boxes.bossBar.right <= 391, `mobile boss bar should stay in viewport, ${JSON.stringify(boxes.bossBar)}`);
if (boxes.vitals) assert(!rectsOverlap(boxes.bossBar, boxes.vitals), `mobile boss bar overlaps vitals: ${JSON.stringify({ bar: boxes.bossBar, vitals: boxes.vitals })}`);
if (boxes.score) assert(!rectsOverlap(boxes.bossBar, boxes.score), `mobile boss bar overlaps score: ${JSON.stringify({ bar: boxes.bossBar, score: boxes.score })}`);
await waitForInvulnLabel("ВЫХОДИТ");
await captureShot("boss_intro_mobile.png");

await debug.skipIntro();
await waitForIntroEnd();
await debug.setBossHpRatio(PHASE2_RATIO);
await waitForHud();
mobile = await overflowX();
assert(mobile.overflowX <= 1 && mobile.bodyOverflowX <= 1, `mobile phase line must not overflow, ${JSON.stringify(mobile)}`);
boxes = await hudBoxes();
assert(boxes.bossLine && boxes.bossLine.width > 0, "mobile should show the phase line");
assert(boxes.bossLine.left >= -1 && boxes.bossLine.right <= 391, `mobile phase line should stay in viewport, ${JSON.stringify(boxes.bossLine)}`);
assert(boxes.bossBar && !rectsOverlap(boxes.bossBar, boxes.bossLine), `mobile phase line overlaps boss bar: ${JSON.stringify({ bar: boxes.bossBar, line: boxes.bossLine })}`);
await captureShot("boss_phase_mobile.png");

await waitForPhaseShiftEnd();
await debug.killBoss();
await waitUntil(async () => (await debug.presentation()).finisher === true, 6000, "mobile finisher");
await waitForHud();
mobile = await overflowX();
assert(mobile.overflowX <= 1 && mobile.bodyOverflowX <= 1, `mobile finisher must not overflow, ${JSON.stringify(mobile)}`);
boxes = await hudBoxes();
assert(boxes.finisher && boxes.finisher.width > 0, "mobile should show the finisher banner");
assert(boxes.finisher.left >= -1 && boxes.finisher.right <= 391, `mobile finisher banner should stay in viewport, ${JSON.stringify(boxes.finisher)}`);
if (boxes.bossBar) assert(!rectsOverlap(boxes.finisher, boxes.bossBar), `mobile finisher overlaps boss bar: ${JSON.stringify({ finisher: boxes.finisher, bar: boxes.bossBar })}`);
await captureShot("boss_finisher_mobile.png");

if (consoleErrors.length) fail(`console error(s): ${consoleErrors[0]}`);

await browser.close();
server.close();
console.log("VERIFY BOSSES OK: intro, phases, patterns, anti-oneshot, names, HUD, pause, reset, and mobile layout passed");
