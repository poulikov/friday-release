/**
 * Runtime check for «Глубокий релиз» (#66–#69): 20-wave campaign, incident grades,
 * endless loops, engineer roles, persistence, victory goals, pause, reset, and 390×844 layout.
 *
 * Usage: npm run build && node scripts/verify-progression.mjs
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
  console.error("VERIFY PROGRESSION FAIL: no build output, run `npm run build` first");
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
  console.error("VERIFY PROGRESSION FAIL:", msg);
  server.close();
  process.exit(1);
};

const assert = (cond, msg) => { if (!cond) fail(msg); };
const nearly = (actual, expected, eps, msg) => {
  assert(Math.abs(actual - expected) <= eps, `${msg}: expected ${expected} ± ${eps}, got ${actual}`);
};

const CAREER_KEY = "fridayRelease.career.v1";
const STAGE_BY_WAVE = {
  1: { id: "dev", hud: "1/4 · Dev / Local" },
  5: { id: "dev", hud: "1/4 · Dev / Local" },
  6: { id: "staging", hud: "2/4 · Staging / QA" },
  10: { id: "staging", hud: "2/4 · Staging / QA" },
  11: { id: "preprod", hud: "3/4 · Pre-Prod / Canary" },
  15: { id: "preprod", hud: "3/4 · Pre-Prod / Canary" },
  16: { id: "prod", hud: "4/4 · Production, 18:00" },
  20: { id: "prod", hud: "4/4 · Production, 18:00" },
};
const BOSS_NAMES = {
  5: "Легаси-Монолит",
  10: "Король Техдолга",
  15: "Монолит Продакшна",
  20: "Техдолг Продакшна",
  40: "Техдолг Продакшна v2.0",
  60: "Аудит Бесконечности",
  80: "Техдолг Продакшна v4.0",
};
const ROLE_MAX_HP = { developer: 95, qa: 100, sre: 120, security: 100 };
const K_NULL = 0;
const TANK_HP = 8000;
const SCANNER_DAMAGE = 14;
const COFFEE_HEAL = 20;
const BOSS_FIRST_ATTACK_CD = 2.2;
const SEV2_BOSS_ATTACK_RATE_MUL = 1.15;
const SEV1_HEAL_MUL = 0.7;
const SEV1_ENV_DAMAGE_MUL = 1.2;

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

async function bootPage() {
  await page.goto(`http://127.0.0.1:${port}/?verify=1`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__GAME_READY__ === true, null, { timeout: 15000 });
  await page.evaluate(() => {
    window.__fridayGame.setQuality("low");
    window.__fridayGame.setDifficulty("devops");
    window.__progressionKeepAlive = true;
    if (window.__progressionKeepAliveTimer) clearInterval(window.__progressionKeepAliveTimer);
    window.__progressionKeepAliveTimer = setInterval(() => {
      const g = window.__fridayGame;
      if (!g || !window.__progressionKeepAlive) return;
      g.hitStop = 0;
      if (g.hp < 18) g.hp = g.maxHp;
      g.invuln = Math.max(g.invuln, 8);
    }, 150);
  });
}

await bootPage();
await page.evaluate(() => window.__fridayGame.resetCareerProgress());

let fireLocked = true;
const debug = {
  stage: () => page.evaluate(() => window.__gameDebug.stage()),
  gate: () => page.evaluate(() => window.__gameDebug.gate()),
  deals: () => page.evaluate(() => window.__gameDebug.deals()),
  combat: () => page.evaluate(() => window.__gameDebug.combat()),
  hud: () => page.evaluate(() => window.__fridayGame.snapshot()),
  grades: () => page.evaluate(() => window.__gameDebug.grades()),
  role: () => page.evaluate(() => window.__gameDebug.role()),
  loop: () => page.evaluate(() => window.__gameDebug.loop()),
  boss: () => page.evaluate(() => window.__gameDebug.boss()),
  start: async () => {
    await page.evaluate(() => { window.__progressionKeepAlive = true; });
    await page.evaluate(() => window.__gameDebug.startRun());
    await page.evaluate(() => window.__gameDebug.setIncidentsAuto(false));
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
    if (n % 5 === 0) {
      await waitUntil(async () => {
        const snap = await debug.boss();
        return snap && snap.active && snap.wave === n;
      }, 5000, `boss spawn on wave ${n}`);
    }
    if (holdSpawns) await page.evaluate(() => window.__gameDebug.holdWaveSpawns());
    if (clearEnemies) await page.evaluate(() => window.__gameDebug.clearEnemies());
  },
  jumpLoop: async (loop, localWave, opts) => {
    const wave = (loop - 1) * 20 + localWave;
    await debug.jump(wave, opts);
  },
  pause: () => page.evaluate(() => window.__gameDebug.pause()),
  pick: (i = 0) => page.evaluate((idx) => window.__gameDebug.pickUpgrade(idx), i),
  clearWave: () => page.evaluate(() => window.__gameDebug.clearWave()),
  victory: () => page.evaluate(() => window.__gameDebug.victory()),
  continueEndless: () => page.evaluate(() => window.__gameDebug.continueEndless()),
  enterGate: (id) => page.evaluate((gate) => window.__gameDebug.enterGate(gate), id),
  unlockGrade: (id) => page.evaluate((grade) => window.__gameDebug.unlockGrade(grade), id),
  selectGrade: (id) => page.evaluate((grade) => window.__gameDebug.selectGrade(grade), id),
  unlockRole: (id) => page.evaluate((role) => window.__gameDebug.unlockRole(role), id),
  selectRole: (id) => page.evaluate((role) => window.__gameDebug.selectRole(role), id),
  skipIntro: () => page.evaluate(() => window.__gameDebug.skipBossIntro()),
  setBossHpRatio: (ratio) => page.evaluate((r) => window.__gameDebug.setBossHpRatio(r), ratio),
  setHp: (hp, maxHp) => page.evaluate(([h, m]) => window.__gameDebug.setHp(h, m), [hp, maxHp]),
  setPlayer: (x, z) => page.evaluate(([px, pz]) => window.__gameDebug.setPlayerPos(px, pz), [x, z]),
  spawn: (kind, x, z) => page.evaluate(([k, sx, sz]) => window.__gameDebug.spawnEnemyAt(k, sx, sz), [kind, x, z]),
  setEnemyHp: (index, hp) => page.evaluate(([i, n]) => window.__gameDebug.setEnemyHp(i, n), [index, hp]),
  setEnemyPos: (index, x, z) => page.evaluate(([i, x, z]) => window.__gameDebug.setEnemyPos(i, x, z), [index, x, z]),
  stun: (duration = 30) => page.evaluate((d) => window.__gameDebug.stunEnemies(d), duration),
  spawnPickup: (kind, x, z) => page.evaluate(([k, px, pz]) => window.__gameDebug.spawnPickup(k, px, pz), [kind, x, z]),
  startScanner: () => page.evaluate(() => window.__gameDebug.startScanner()),
  lockFire: async (locked) => {
    fireLocked = locked;
    await page.evaluate((on) => window.__gameDebug.lockFire(on), locked);
  },
  resetCareer: () => page.evaluate(() => window.__fridayGame.resetCareerProgress()),
};

async function waitUntil(predicate, timeoutMs, label) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const result = await predicate();
    if (result) return result;
    await page.waitForTimeout(40);
  }
  const hud = await debug.hud().catch(() => null);
  const grades = await debug.grades().catch(() => null);
  const role = await debug.role().catch(() => null);
  fail(`timeout waiting for ${label}; hud=${JSON.stringify({
    state: hud?.state,
    wave: hud?.wave,
    loop: hud?.loop,
    grade: hud?.gradeId,
    role: hud?.roleId,
  })} grades=${JSON.stringify(grades)} role=${JSON.stringify({ selected: role?.selected, run: role?.run, unlocked: role?.unlocked })}`);
}

async function captureShot(name) {
  const dir = await resolveShotDir();
  await page.waitForTimeout(180);
  await page.screenshot({ path: join(dir, name), type: "png" });
}

async function waitForUpgrade() {
  await waitUntil(async () => (await debug.deals()).state === "upgrade", 2500, "upgrade screen");
}

async function waitForGatePhase() {
  await waitUntil(async () => (await debug.gate()).gatePhase === true, 2500, "gate phase");
}

async function waitForPlaying() {
  await waitUntil(async () => (await debug.deals()).state === "playing", 2500, "playing state");
}

async function waitForVictory() {
  await waitUntil(async () => (await debug.deals()).state === "victory", 4000, "victory screen");
}

async function waitForTitle() {
  await waitUntil(async () => (await debug.hud()).state === "title", 2500, "title screen");
}

async function pickRegular() {
  const snap = await debug.deals();
  const idx = snap.choiceCards.findIndex((card) => card.kind === "upgrade");
  assert(idx >= 0, `expected a regular upgrade card, got ${JSON.stringify(snap.choiceCards)}`);
  await debug.pick(idx);
}

async function openGatesAfterWave(wave) {
  await debug.jump(wave);
  await debug.clearWave();
  await waitForUpgrade();
  await pickRegular();
  await waitForGatePhase();
  const gate = await debug.gate();
  assert(gate.wave === wave, `gate phase should stay on wave ${wave}, got ${gate.wave}`);
  assert(gate.gates.length === 2, `expected 2 gates after wave ${wave}, got ${gate.gates.length}`);
  return gate;
}

function overflowX() {
  return page.evaluate(() => ({
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    bodyOverflowX: document.body.scrollWidth - document.body.clientWidth,
    viewport: window.innerWidth,
  }));
}

async function boxOf(sel) {
  return page.evaluate((selector) => {
    const el = document.querySelector(selector);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
  }, sel);
}

function assertInViewport(box, label, width = 391) {
  assert(box && box.width > 0 && box.height > 0, `${label} should be visible`);
  assert(box.left >= -1 && box.right <= width, `${label} should stay in viewport, ${JSON.stringify(box)}`);
}

async function readCareer() {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }, CAREER_KEY);
}

async function reloadGame() {
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__GAME_READY__ === true, null, { timeout: 15000 });
  await page.evaluate(() => {
    window.__fridayGame.setQuality("low");
    window.__fridayGame.setDifficulty("devops");
    window.__progressionKeepAlive = true;
    if (window.__progressionKeepAliveTimer) clearInterval(window.__progressionKeepAliveTimer);
    window.__progressionKeepAliveTimer = setInterval(() => {
      const g = window.__fridayGame;
      if (!g || !window.__progressionKeepAlive) return;
      g.hitStop = 0;
      if (g.hp < 18) g.hp = g.maxHp;
      g.invuln = Math.max(g.invuln, 8);
    }, 150);
  });
}

async function winCampaign() {
  const hud = await debug.hud();
  if (hud.state === "title") await debug.start();
  else if (hud.state !== "playing") {
    await debug.title();
    await debug.start();
  }
  await debug.victory();
  await waitForVictory();
}

async function spawnScaledEnemy(x, z) {
  const hud = await debug.hud();
  const expectedHp = 28 * (1 + (hud.wave - 1) * 0.21) * (1 + 0.25 * (hud.loop - 1));
  for (let attempt = 0; attempt < 12; attempt++) {
    await page.evaluate(() => window.__gameDebug.clearEnemies());
    await debug.spawn(K_NULL, x, z);
    const enemy = await page.evaluate(() => {
      const spawned = window.__fridayGame.enemies[0];
      return spawned ? { hp: spawned.hp, damage: spawned.damage } : null;
    });
    if (enemy && Math.abs(enemy.hp - expectedHp) < 0.6) return enemy;
  }
  fail(`could not spawn a non-elite enemy for loop scaling, expected HP ${expectedHp}`);
}

async function spawnTank(x, z, { champion = false } = {}) {
  await page.evaluate(() => window.__gameDebug.clearEnemies());
  await debug.spawn(K_NULL, x, z);
  await debug.setEnemyHp(0, TANK_HP);
  await debug.setEnemyPos(0, x, z);
  await debug.stun(30);
  if (champion) {
    await page.evaluate(() => {
      const enemy = window.__fridayGame.enemies[0];
      if (enemy) enemy.champion = true;
    });
  }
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
    const fireCd = g.fireCd;
    debugApi.lockFire(true);
    const settleStart = performance.now();
    while (debugApi.combat().bulletCount > 0 && performance.now() - settleStart < 1800) {
      await new Promise((resolve) => setTimeout(resolve, 16));
    }
    return {
      fired: g.snapshot().stats.shotsFired - shotsBefore,
      lastDamage: debugApi.combat().lastPlayerShotDamage,
      fireCd,
    };
  });
}

async function measureShotDamage({ champion = false } = {}) {
  await debug.setPlayer(0, 0);
  await spawnTank(0, 4.2, { champion });
  const hpBefore = (await debug.combat()).enemies[0].hp;
  const volley = await fireOneVolley();
  fireLocked = true;
  const enemy = (await debug.combat()).enemies[0];
  return {
    lost: hpBefore - (enemy?.hp ?? 0),
    lastDamage: volley.lastDamage,
    fireCd: volley.fireCd,
    fired: volley.fired,
  };
}

async function collectCoffee() {
  await page.evaluate(() => { window.__progressionKeepAlive = false; });
  await page.evaluate(() => window.__gameDebug.clearPickups());
  await debug.setPlayer(0, 0);
  await debug.setHp(10);
  await debug.spawnPickup(1, 0, 0);
  await waitUntil(async () => (await debug.deals()).pickupCount === 0, 2500, "coffee pickup");
  await page.evaluate(() => { window.__progressionKeepAlive = true; });
}

async function scannerHitDamage() {
  await page.evaluate(() => { window.__progressionKeepAlive = false; });
  await page.evaluate(() => { window.__fridayGame.invuln = 0; });
  await debug.setHp(100, 100);
  await debug.startScanner();
  await waitUntil(async () => (await debug.gate()).scannerPhase === "warn", 1500, "scanner warning");
  const beam = await page.evaluate(() => window.__fridayGame.scannerBeam);
  assert(beam, "scanner warning should create a beam");
  await debug.setPlayer(beam.originX, beam.originZ);
  await waitUntil(async () => (await debug.deals()).hp < 100, 2500, "scanner damage");
  const hp = (await debug.deals()).hp;
  await page.evaluate(() => { window.__progressionKeepAlive = true; });
  await page.evaluate(() => { window.__fridayGame.invuln = 8; });
  return 100 - hp;
}

async function waitForBossReady(wave) {
  await waitUntil(async () => {
    const snap = await debug.boss();
    return snap && snap.active && snap.wave === wave;
  }, 5000, `boss spawn on wave ${wave}`);
  await debug.pause();
  await waitUntil(async () => (await debug.deals()).state === "paused", 2000, "pause after boss spawn");
  await debug.skipIntro();
  const snap = await debug.boss();
  assert(snap && snap.active && snap.intro === false, `boss intro should be skipped on wave ${wave}, got ${JSON.stringify(snap)}`);
  return snap;
}

// --- Title defaults: only SEV-4 and Разработчик ---
await waitForTitle();
let grades = await debug.grades();
let role = await debug.role();
assert(grades.maxUnlocked === "sev4", `fresh career should unlock only SEV-4, got ${grades.maxUnlocked}`);
assert(grades.selected === "sev4" && grades.run === "sev4", `fresh career should select SEV-4, got ${JSON.stringify(grades)}`);
assert(grades.grades.filter((item) => item.unlocked).map((item) => item.id).join(",") === "sev4", `only SEV-4 should be open, got ${JSON.stringify(grades.grades)}`);
assert(role.unlocked.join(",") === "developer", `fresh career should unlock only developer, got ${JSON.stringify(role.unlocked)}`);
assert(role.selected === "developer", `fresh career should select developer, got ${role.selected}`);
assert((await page.locator("[data-grade-id='sev4']").getAttribute("data-grade-locked")) === "false", "SEV-4 should be selectable");
for (const id of ["sev3", "sev2", "sev1"]) {
  assert((await page.locator(`[data-grade-id='${id}']`).getAttribute("data-grade-locked")) === "true", `${id} should start locked`);
}
assert((await page.locator("[data-role-id='developer']").getAttribute("data-role-locked")) === "false", "developer should be selectable");
for (const id of ["qa", "sre", "security"]) {
  assert((await page.locator(`[data-role-id='${id}']`).getAttribute("data-role-locked")) === "true", `${id} should start locked`);
}

// --- Campaign: stages, bosses, gates, victory ---
await debug.start();
for (const wave of [1, 5, 6, 10, 11, 15, 16, 20]) {
  await debug.jump(wave);
  const expected = STAGE_BY_WAVE[wave];
  const stage = await debug.stage();
  const hud = await debug.hud();
  assert(stage.id === expected.id, `wave ${wave} should be stage ${expected.id}, got ${stage.id}`);
  assert(hud.stageHudLabel === expected.hud, `wave ${wave} HUD label should be ${expected.hud}, got ${hud.stageHudLabel}`);
  assert(hud.victoryWave === 20, `campaign HUD should use victory wave 20, got ${hud.victoryWave}`);
  assert(stage.loop === 1 && stage.localWave === wave, `campaign wave ${wave} should stay in loop 1, got ${JSON.stringify(stage)}`);
}
assert(((await page.locator(".hud-wave strong").textContent()) ?? "").includes("ВОЛНА 20/20"), "campaign HUD should show ВОЛНА 20/20");

for (const wave of [5, 10, 15, 20]) {
  await debug.jump(wave);
  const boss = await debug.boss();
  assert(boss.active && boss.name === BOSS_NAMES[wave], `wave ${wave} boss should be ${BOSS_NAMES[wave]}, got ${JSON.stringify(boss)}`);
}

for (const wave of [5, 10, 15]) {
  await debug.start();
  const opened = await openGatesAfterWave(wave);
  assert(opened.gates.some((g) => g.id === "urgentPatch") && opened.gates.some((g) => g.id === "coffeeRoom"), `wave ${wave} should open both gates`);
  await debug.enterGate("coffeeRoom");
  await waitForPlaying();
  assert((await debug.stage()).wave === wave + 1, `after coffee room the next wave should start, expected ${wave + 1}`);
}

await debug.start();
await debug.jump(20);
await debug.clearWave();
await waitForVictory();
assert((await debug.gate()).gatePhase === false && (await debug.gate()).gates.length === 0, "wave 20 victory must not open gates");
assert((await page.locator(".victory-card .modal-tag").textContent())?.includes("20/20 ВОЛН ПРОЙДЕНО"), "victory screen should report 20/20 waves");
grades = await debug.grades();
assert(grades.victoryGoal?.title === "Открыт грейд SEV-3: Эскалация", `first SEV-4 win should unlock SEV-3, got ${JSON.stringify(grades.victoryGoal)}`);
assert((await page.locator("[data-victory-goal='true']").textContent())?.includes("Открыт грейд SEV-3: Эскалация"), "victory DOM should show the newly unlocked grade");
assert((await page.locator("[data-victory-role-id='qa']").count()) === 1, "first campaign win should unlock QA");
assert((await debug.role()).unlocked.includes("qa"), "QA should unlock after the first campaign win");
assert(!(await debug.role()).unlocked.includes("sre"), "SRE should stay locked after a SEV-4 win");
let career = await readCareer();
assert(career.maxUnlockedGrade === "sev3", `SEV-4 win should persist maxUnlockedGrade sev3, got ${career.maxUnlockedGrade}`);
assert(career.gradeMedals.includes("sev4"), "first SEV-4 win should award the SEV-4 medal");
assert(career.unlockedRoles.includes("qa"), "first campaign win should persist QA");
const medalsAfterFirstSev4 = career.gradeMedals.slice().sort().join(",");

await debug.title();
await debug.selectGrade("sev4");
await winCampaign();
grades = await debug.grades();
assert(grades.victoryGoal?.title === "Новый цикл: Релиз v2.0", `repeat SEV-4 win should point to the next loop, got ${JSON.stringify(grades.victoryGoal)}`);
assert((await page.locator("[data-victory-goal='true']").textContent())?.includes("Новый цикл: Релиз v2.0"), "victory DOM should show the next loop goal");
career = await readCareer();
assert(career.gradeMedals.slice().sort().join(",") === medalsAfterFirstSev4, `repeat SEV-4 win must not duplicate medals, got ${JSON.stringify(career.gradeMedals)}`);

await debug.title();
await debug.selectGrade("sev3");
assert((await debug.grades()).selected === "sev3", "SEV-3 should be selectable after the SEV-4 win");
await winCampaign();
grades = await debug.grades();
assert(grades.maxUnlocked === "sev2", `SEV-3 win should unlock SEV-2, got ${grades.maxUnlocked}`);
assert(grades.victoryGoal?.title === "Открыт грейд SEV-2: Ночной дежурный", `SEV-3 win should show the SEV-2 unlock, got ${JSON.stringify(grades.victoryGoal)}`);
assert((await debug.role()).unlocked.includes("sre"), "SRE should unlock after a SEV-3 win");
assert((await page.locator("[data-victory-role-id='sre']").count()) === 1, "victory screen should show the SRE unlock");
career = await readCareer();
assert(career.gradeMedals.includes("sev3"), "first SEV-3 win should award the SEV-3 medal");

await debug.title();
await debug.selectGrade("sev2");
await winCampaign();
grades = await debug.grades();
assert(grades.maxUnlocked === "sev1", `SEV-2 win should unlock SEV-1, got ${grades.maxUnlocked}`);
assert(grades.victoryGoal?.title === "Открыт грейд SEV-1: Релиз без QA", `SEV-2 win should show the SEV-1 unlock, got ${JSON.stringify(grades.victoryGoal)}`);
assert((await debug.role()).unlocked.includes("security"), "security should unlock after a SEV-2 win");
assert((await page.locator("[data-victory-role-id='security']").count()) === 1, "victory screen should show the security unlock");

await debug.title();
await debug.selectGrade("sev1");
await winCampaign();
grades = await debug.grades();
assert(grades.victoryGoal?.title === "Все грейды пройдены", `SEV-1 win should complete grades, got ${JSON.stringify(grades.victoryGoal)}`);
assert(grades.victoryGoal?.detail.includes("Новый цикл: Релиз v2.0"), `completed grades should offer the next loop, got ${JSON.stringify(grades.victoryGoal)}`);
career = await readCareer();
assert(["sev4", "sev3", "sev2", "sev1"].every((id) => career.gradeMedals.includes(id)), `all grade medals should be stored, got ${JSON.stringify(career.gradeMedals)}`);
const medalsAfterFirstClears = career.gradeMedals.slice().sort().join(",");

await debug.title();
await debug.selectGrade("sev4");
await winCampaign();
career = await readCareer();
assert(career.gradeMedals.slice().sort().join(",") === medalsAfterFirstClears, `later SEV-4 win must not duplicate medals, got ${JSON.stringify(career.gradeMedals)}`);
assert(career.maxUnlockedGrade === "sev1", "repeat lower-grade win must keep SEV-1 unlocked");

// --- Grade rules ---
await debug.title();
await debug.resetCareer();
await debug.selectGrade("sev4");
await debug.start();
await debug.jump(3, { holdSpawns: true, clearEnemies: false });
assert((await page.evaluate(() => window.__gameDebug.championCount())) === 0, "SEV-4 wave 3 should not add an extra elite");

await debug.title();
await debug.unlockGrade("sev3");
await debug.selectGrade("sev3");
await debug.start();
await debug.jump(3, { holdSpawns: true, clearEnemies: false });
assert((await page.evaluate(() => window.__gameDebug.championCount())) >= 1, "SEV-3 wave 3 should spawn an extra elite");
await debug.jump(5, { holdSpawns: true, clearEnemies: false });
assert((await page.evaluate(() => window.__gameDebug.championCount())) === 0, "SEV-3 boss waves should not add the extra elite");

await debug.title();
await debug.unlockGrade("sev2");
await debug.selectGrade("sev2");
await debug.start();
await debug.jump(5);
nearly((await waitForBossReady(5)).cd, BOSS_FIRST_ATTACK_CD / SEV2_BOSS_ATTACK_RATE_MUL, 0.05, "SEV-2 first boss attack cooldown");
await debug.pause();
await waitForPlaying();
await debug.setBossHpRatio(0.66);
await waitUntil(async () => {
  const snap = await debug.boss();
  return snap.phase === 2 && snap.phaseShiftTimer <= 0 && snap.invulnerable === false;
}, 4000, "SEV-2 phase 2");
await debug.setBossHpRatio(0.33);
await waitUntil(async () => {
  const snap = await debug.boss();
  return snap.phase === 3 && snap.phaseShiftTimer <= 0 && snap.invulnerable === false;
}, 4000, "SEV-2 phase 3");
const sev2Fan = await page.evaluate(() => {
  const before = window.__gameDebug.boss().enemyBulletCount;
  window.__fridayGame.maybeFireSev2Phase3Fan();
  return { before, after: window.__gameDebug.boss().enemyBulletCount };
});
assert(sev2Fan.after === sev2Fan.before + 5, `SEV-2 phase 3 should fire a 5-shot aimed fan, got ${JSON.stringify(sev2Fan)}`);

await debug.title();
await debug.selectGrade("sev4");
await debug.start();
await debug.jump(5);
nearly((await waitForBossReady(5)).cd, BOSS_FIRST_ATTACK_CD, 0.05, "SEV-4 first boss attack cooldown");
await debug.pause();
await waitForPlaying();
await debug.setBossHpRatio(0.66);
await waitUntil(async () => {
  const snap = await debug.boss();
  return snap.phase === 2 && snap.phaseShiftTimer <= 0 && snap.invulnerable === false;
}, 4000, "SEV-4 phase 2");
await debug.setBossHpRatio(0.33);
await waitUntil(async () => {
  const snap = await debug.boss();
  return snap.phase === 3 && snap.phaseShiftTimer <= 0 && snap.invulnerable === false;
}, 4000, "SEV-4 phase 3");
const sev4Fan = await page.evaluate(() => {
  const before = window.__gameDebug.boss().enemyBulletCount;
  window.__fridayGame.maybeFireSev2Phase3Fan();
  return { before, after: window.__gameDebug.boss().enemyBulletCount };
});
assert(sev4Fan.after === sev4Fan.before, `SEV-4 phase 3 must not fire the SEV-2 fan, got ${JSON.stringify(sev4Fan)}`);

await debug.title();
await debug.unlockGrade("sev1");
await debug.selectGrade("sev1");
await debug.start();
await collectCoffee();
nearly((await debug.deals()).hp, 10 + COFFEE_HEAL * SEV1_HEAL_MUL, 0.2, "SEV-1 coffee heal");
await debug.jump(6);
const sev1Scanner = await scannerHitDamage();
nearly(sev1Scanner, SCANNER_DAMAGE * SEV1_ENV_DAMAGE_MUL, 0.3, "SEV-1 scanner damage");

await debug.title();
await debug.selectGrade("sev4");
await debug.start();
await collectCoffee();
nearly((await debug.deals()).hp, 10 + COFFEE_HEAL, 0.2, "SEV-4 coffee heal");

// --- Roles: unlocks already covered; perks, trade-offs, mid-run lock ---
await debug.title();
await debug.resetCareer();
await debug.start();
nearly((await debug.hud()).maxHp, ROLE_MAX_HP.developer, 0.1, "developer max HP");
role = await debug.role();
nearly(role.fireRateMul, 1.1, 0.001, "developer fire-rate perk");
nearly(role.modifiers.maxHpMul, 0.95, 0.001, "developer max-HP trade-off");
const developerShot = await measureShotDamage();
assert(developerShot.fired === 1, `developer should fire one volley, got ${JSON.stringify(developerShot)}`);
nearly(developerShot.lastDamage, 21, 0.05, "developer baseline projectile damage");

await debug.title();
await debug.unlockRole("qa");
await debug.selectRole("qa");
await debug.start();
nearly((await debug.hud()).maxHp, ROLE_MAX_HP.qa, 0.1, "QA max HP");
role = await debug.role();
nearly(role.modifiers.telegraphLeadSec, 0.3, 0.001, "QA telegraph lead");
const qaRegular = await measureShotDamage({ champion: false });
const qaElite = await measureShotDamage({ champion: true });
nearly(qaRegular.lost / qaRegular.lastDamage, 0.9, 0.05, "QA regular-enemy damage trade-off");
nearly(qaElite.lost / qaElite.lastDamage, 1.1, 0.05, "QA elite damage perk");

await debug.title();
await debug.unlockRole("sre");
await debug.selectRole("sre");
await debug.start();
nearly((await debug.hud()).maxHp, ROLE_MAX_HP.sre, 0.1, "SRE max HP");
role = await debug.role();
nearly(role.dashCooldown, 2.2 * 0.85, 0.02, "SRE dash cooldown perk");
nearly(role.modifiers.projectileDamageMul, 0.92, 0.001, "SRE projectile trade-off");
const sreShot = await measureShotDamage();
nearly(sreShot.lastDamage / developerShot.lastDamage, 0.92, 0.03, "SRE projectile damage trade-off");

await debug.title();
await debug.unlockRole("security");
await debug.selectRole("security");
await debug.start();
nearly((await debug.hud()).maxHp, ROLE_MAX_HP.security, 0.1, "security max HP");
role = await debug.role();
nearly(role.moveSpeed, 11.6 * 0.94, 0.02, "security move-speed trade-off");
nearly(role.modifiers.incomingDamageMul, 0.88, 0.001, "security incoming-damage perk");
nearly(role.modifiers.envDamageMul, 0.75, 0.001, "security environment-damage perk");
await page.evaluate(() => { window.__progressionKeepAlive = false; window.__fridayGame.invuln = 0; });
await debug.setHp(80, 100);
await page.evaluate(() => window.__fridayGame.damagePlayer(20, "nullbug"));
nearly((await debug.deals()).hp, 80 - 20 * 0.88, 0.2, "security incoming damage");
await page.evaluate(() => { window.__progressionKeepAlive = true; window.__fridayGame.invuln = 8; });
await debug.jump(6);
const securityScanner = await scannerHitDamage();
nearly(securityScanner, SCANNER_DAMAGE * 0.75 * 0.88, 0.35, "security scanner damage");

await debug.title();
await debug.selectRole("qa");
await debug.start();
assert((await debug.role()).run === "qa", "run should keep the selected QA role");
await page.evaluate(() => window.__fridayGame.setRole("developer"));
assert((await debug.role()).run === "qa" && (await debug.role()).selected === "qa", "role must not change mid-run");
assert((await debug.hud()).roleId === "qa", "HUD should keep the run role");

// --- Pause shows grade and role ---
await debug.pause();
await waitUntil(async () => (await debug.deals()).state === "paused", 2000, "pause");
const pauseGrade = await page.locator("[data-pause-grade='true']").textContent();
const pauseRole = await page.locator("[data-pause-role='true']").textContent();
assert(pauseGrade.includes("SEV-4") && pauseGrade.includes("Плановый релиз"), `pause should show the active grade, got ${pauseGrade}`);
assert(pauseRole.includes("QA") && pauseRole.includes("Перк:") && pauseRole.includes("Трейд-офф:"), `pause should show the active role, got ${pauseRole}`);
await debug.pause();
await waitForPlaying();

// --- Persistence, legacy save, career reset ---
await debug.title();
await debug.resetCareer();
await debug.unlockGrade("sev2");
await debug.selectGrade("sev2");
await debug.unlockRole("qa");
await debug.unlockRole("sre");
await debug.selectRole("sre");
await debug.start();
await debug.jump(21);
assert((await debug.loop()).loop === 2, "setup: loop 2 before persistence");
career = await readCareer();
assert(career.maxUnlockedGrade === "sev2" && career.selectedGrade === "sev2", `career should store unlocked/selected grade, got ${JSON.stringify(career)}`);
assert(career.selectedRole === "sre" && career.unlockedRoles.includes("sre"), `career should store roles, got ${JSON.stringify(career)}`);
assert(career.bestLoop === 2, `bestLoop should persist as 2, got ${career.bestLoop}`);

await reloadGame();
await waitForTitle();
grades = await debug.grades();
role = await debug.role();
assert(grades.maxUnlocked === "sev2" && grades.selected === "sev2", `reload should restore grade progress, got ${JSON.stringify(grades)}`);
assert(role.selected === "sre" && role.unlocked.includes("qa") && role.unlocked.includes("sre"), `reload should restore roles, got ${JSON.stringify(role)}`);
assert((await debug.hud()).career.bestLoop === 2, `reload should restore bestLoop 2, got ${(await debug.hud()).career.bestLoop}`);
assert((await page.locator("[data-grade-id='sev2']").getAttribute("data-grade-locked")) === "false", "SEV-2 should stay unlocked after reload");
assert((await page.locator("[data-role-id='sre']").getAttribute("data-role-locked")) === "false", "SRE should stay unlocked after reload");

await page.evaluate((key) => {
  window.__fridayGame.career.save = () => {};
  localStorage.setItem(key, JSON.stringify({
    version: 1,
    totalXp: 40,
    totalKills: 3,
    totalRuns: 1,
    totalWins: 0,
    bossesKilled: 0,
    bestCombo: 2,
    bestWaveEver: 4,
    maxScoreEver: 120,
    hotfixesUsed: 0,
    dashesUsed: 1,
    coffeesUsed: 0,
    equippedWeapon: "macro",
    unlockedWeapons: ["macro"],
    claimedMerits: [],
    seenThreats: [],
  }));
}, CAREER_KEY);
await reloadGame();
await waitForTitle();
grades = await debug.grades();
role = await debug.role();
assert(grades.maxUnlocked === "sev4" && grades.selected === "sev4", `legacy save should default to SEV-4, got ${JSON.stringify(grades)}`);
assert(role.selected === "developer" && role.unlocked.join(",") === "developer", `legacy save should default to developer, got ${JSON.stringify(role)}`);
assert((await debug.hud()).career.bestLoop === 1, `legacy save should default bestLoop to 1, got ${(await debug.hud()).career.bestLoop}`);

await debug.unlockGrade("sev1");
await debug.unlockRole("security");
await debug.selectGrade("sev1");
await debug.selectRole("security");
await page.locator(".career-cta").click();
await waitUntil(async () => (await page.locator(".reset-career-btn").count()) === 1, 2000, "arsenal reset button");
await page.locator(".reset-career-btn").click();
await page.locator(".reset-career-btn").click();
await page.locator(".arsenal-close-cta").click();
await waitForTitle();
grades = await debug.grades();
role = await debug.role();
career = await readCareer();
assert(grades.maxUnlocked === "sev4" && grades.selected === "sev4", `career reset should restore SEV-4, got ${JSON.stringify(grades)}`);
assert(role.selected === "developer" && role.unlocked.join(",") === "developer", `career reset should restore developer, got ${JSON.stringify(role)}`);
assert(career.bestLoop === 1 && career.gradeMedals.length === 0, `career reset should clear medals and bestLoop, got ${JSON.stringify(career)}`);

// --- Endless loops ---
await debug.resetCareer();
await debug.start();
await winCampaign();
await debug.continueEndless();
await waitForUpgrade();
await pickRegular();
await waitForGatePhase();
assert((await debug.gate()).wave === 20, "continuing after victory should open gates on wave 20");
await debug.enterGate("coffeeRoom");
await waitForPlaying();
assert((await debug.stage()).id === "dev" && (await debug.stage()).wave === 21, "endless continuation should start wave 21 on Dev / Local");
assert((await debug.loop()).loop === 2 && (await debug.loop()).localWave === 1, `wave 21 should be loop 2 local wave 1, got ${JSON.stringify(await debug.loop())}`);
assert((await debug.hud()).endless === true && (await debug.hud()).loopLabel === "v2.0", "HUD snapshot should enter Релиз v2.0");
assert(((await page.locator(".hud-wave strong").textContent()) ?? "").includes("v2.0 · ВОЛНА 21 · ∞"), "HUD should show the loop next to the wave");

await debug.jumpLoop(2, 6);
assert((await debug.stage()).id === "staging" && (await debug.stage()).localWave === 6, "loop 2 local wave 6 should be Staging");
await debug.jumpLoop(2, 11);
assert((await debug.stage()).id === "preprod" && (await debug.stage()).localWave === 11, "loop 2 local wave 11 should be Pre-Prod");
await debug.jumpLoop(2, 16);
assert((await debug.stage()).id === "prod" && (await debug.stage()).localWave === 16, "loop 2 local wave 16 should be Production");

await debug.jump(25);
assert((await debug.boss()).name === "Легаси-Монолит", `loop 2 local wave 5 boss should stay Легаси-Монолит, got ${(await debug.boss()).name}`);
await debug.jump(40);
assert((await debug.boss()).name === BOSS_NAMES[40], `loop 2 boss should be ${BOSS_NAMES[40]}, got ${(await debug.boss()).name}`);
await debug.jump(60);
assert((await debug.boss()).name === BOSS_NAMES[60], `loop 3 boss should be ${BOSS_NAMES[60]}, got ${(await debug.boss()).name}`);
await debug.jump(80);
assert((await debug.boss()).name === BOSS_NAMES[80], `loop 4 boss should be ${BOSS_NAMES[80]}, got ${(await debug.boss()).name}`);

await debug.start();
await debug.jump(1);
const loop1Enemy = await spawnScaledEnemy(6, 0);
await debug.jump(21);
const loop2Enemy = await spawnScaledEnemy(6, 0);
const waveHpRatio = (1 + 20 * 0.21) / 1;
nearly(loop2Enemy.hp / loop1Enemy.hp, waveHpRatio * 1.25, 0.05, "loop 2 enemy HP multiplier");
nearly(loop2Enemy.damage / loop1Enemy.damage, 1.08, 0.02, "loop 2 enemy damage multiplier");

await debug.jump(5);
const loop1BossHp = (await debug.boss()).maxHp;
await debug.jump(25);
nearly((await debug.boss()).maxHp / loop1BossHp, ((720 + 25 * 210) / (720 + 5 * 210)) * 1.25, 0.02, "loop 2 boss HP multiplier");

await debug.jump(1);
nearly(await page.evaluate(() => window.__fridayGame.loopSpawnMultiplier()), 1, 0.001, "loop 1 spawn interval multiplier");
await debug.jump(21);
nearly(await page.evaluate(() => window.__fridayGame.loopSpawnMultiplier()), 0.95, 0.001, "loop 2 spawn interval multiplier");
await debug.jump(41);
nearly(await page.evaluate(() => window.__fridayGame.loopSpawnMultiplier()), 0.9, 0.001, "loop 3 spawn interval multiplier");
await debug.jump(121);
nearly(await page.evaluate(() => window.__fridayGame.loopSpawnMultiplier()), 0.7, 0.001, "loop spawn interval floor");

const winsBeforeLoop = (await readCareer()).totalWins;
const gradeBeforeLoop = (await debug.grades()).maxUnlocked;
await debug.jump(40);
await debug.clearWave();
await waitForUpgrade();
await pickRegular();
await waitForGatePhase();
assert((await debug.gate()).wave === 40 && (await debug.gate()).stageId === "prod", "loop 2 finale should open gates on wave 40");
await debug.enterGate("coffeeRoom");
await waitForPlaying();
assert((await debug.stage()).id === "dev" && (await debug.stage()).wave === 41, "entering the loop-2 gate should start loop 3 on Dev / Local");
assert((await debug.hud()).loop === 3 && (await debug.hud()).loopLabel === "v3.0", "wave 41 should be Релиз v3.0");
assert((await readCareer()).totalWins === winsBeforeLoop, "closing a loop must not count as a campaign win");
assert((await debug.grades()).maxUnlocked === gradeBeforeLoop, "closing a loop must not unlock grades");
assert((await readCareer()).bestLoop >= 2, "closing loop 2 should keep bestLoop at least 2");

await debug.jump(60);
await debug.clearWave();
await waitForUpgrade();
await pickRegular();
await waitForGatePhase();
assert((await debug.gate()).wave === 60, "loop 3 finale should open gates on wave 60");

// --- Restart and menu keep unlocks, reset loop/run ---
await debug.title();
await debug.unlockGrade("sev3");
await debug.unlockRole("qa");
await debug.selectGrade("sev3");
await debug.selectRole("qa");
await debug.start();
await debug.jump(21);
assert((await debug.hud()).loop === 2 && (await debug.hud()).gradeId === "sev3" && (await debug.hud()).roleId === "qa", "setup: loop 2 with SEV-3 and QA");
await debug.start();
assert((await debug.hud()).loop === 1 && (await debug.hud()).endless === false && (await debug.hud()).wave === 1, "restart should return to loop 1 wave 1");
assert((await debug.grades()).maxUnlocked === "sev3" && (await debug.role()).unlocked.includes("qa"), "restart must keep unlocked grades and roles");
assert((await debug.hud()).gradeId === "sev3" && (await debug.hud()).roleId === "qa", "restart should keep the selected grade and role");

await debug.jump(21);
await debug.title();
await waitForTitle();
assert((await debug.hud()).loop === 1 && (await debug.hud()).endless === false, "menu exit should return to loop 1");
assert((await debug.grades()).selected === "sev3" && (await debug.role()).selected === "qa", "menu exit must keep selected grade and role");
assert((await page.locator("[data-hud-stage='true']").count()) === 0, "stage HUD should hide in the menu");

// --- Narrow 390×844 layout ---
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(250);
await waitForTitle();
let mobile = await overflowX();
assert(mobile.overflowX <= 1 && mobile.bodyOverflowX <= 1, `mobile title must not overflow horizontally, ${JSON.stringify(mobile)}`);
assertInViewport(await boxOf("[data-grade-select='true']"), "mobile grade picker");
assertInViewport(await boxOf("[data-role-select='true']"), "mobile role picker");
assert((await page.locator("[data-grade-id]").count()) === 4, "mobile title should show all four grades");
assert((await page.locator("[data-role-id]").count()) === 4, "mobile title should show all four roles");
await captureShot("progression_title_mobile.png");

await debug.start();
await winCampaign();
mobile = await overflowX();
assert(mobile.overflowX <= 1 && mobile.bodyOverflowX <= 1, `mobile victory must not overflow, ${JSON.stringify(mobile)}`);
assertInViewport(await boxOf("[data-victory-goal='true']"), "mobile victory next goal");
await captureShot("progression_victory_mobile.png");

await debug.continueEndless();
await waitForUpgrade();
await pickRegular();
await waitForGatePhase();
await debug.enterGate("coffeeRoom");
await waitForPlaying();
await page.waitForTimeout(200);
mobile = await overflowX();
assert(mobile.overflowX <= 1 && mobile.bodyOverflowX <= 1, `mobile loop HUD must not overflow, ${JSON.stringify(mobile)}`);
assert(((await page.locator(".hud-wave strong").textContent()) ?? "").includes("v2.0 · ВОЛНА 21 · ∞"), "mobile HUD should show the loop indicator");
assertInViewport(await boxOf(".hud-wave"), "mobile loop HUD");
await captureShot("progression_loop_hud_mobile.png");

if (consoleErrors.length) fail(`console error(s): ${consoleErrors[0]}`);

await browser.close();
server.close();
console.log("VERIFY PROGRESSION OK: campaign, grades, roles, loops, persistence, pause, reset, and mobile layout passed");
