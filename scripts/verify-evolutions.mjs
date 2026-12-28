/**
 * Runtime check for «Стек релиза» evolutions (#36 registry + #37 combat + #38 HUD):
 * unlock at paired-upgrade max, combat effects, weapon-switch deactivation,
 * upgrade-card hints, combat HUD badges, restart/menu reset, pause freeze.
 *
 * Usage: npm run build && node scripts/verify-evolutions.mjs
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
  console.error("VERIFY EVOLUTIONS FAIL: no build output — run `npm run build` first");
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
  console.error("VERIFY EVOLUTIONS FAIL:", msg);
  server.close();
  process.exit(1);
};

const assert = (cond, msg) => { if (!cond) fail(msg); };

const PAIRS = [
  { id: "staticAnalyzer", weaponId: "laser", upgradeKey: "freeze", maxLevel: 3, name: "Статический анализатор", upgradeName: "Карантин на проде" },
  { id: "canaryDeploy", weaponId: "plasma", upgradeKey: "rockets", maxLevel: 3, name: "Канареечный деплой", upgradeName: "CI/CD конвейер" },
  { id: "rubberDuckDebugging", weaponId: "void", upgradeKey: "ducks", maxLevel: 4, name: "Rubber Duck Debugging", upgradeName: "Резиновые уточки" },
  { id: "distributedTracing", weaponId: "rail", upgradeKey: "drones", maxLevel: 3, name: "Распределённая трассировка", upgradeName: "Микросервисы" },
  { id: "autocomplete", weaponId: "macro", upgradeKey: "multishot", maxLevel: 4, name: "Автодополнение", upgradeName: "Полный залп" },
];

const K_NULL = 0;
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
await page.evaluate(() => {
  window.__fridayGame.setQuality("low");
  window.__evolutionKeepAlive = setInterval(() => {
    const g = window.__fridayGame;
    if (!g) return;
    g.maxHp = 9999;
    g.hp = 9999;
    g.invuln = 8;
    g.hitStop = 0;
  }, 150);
});

let fireLocked = true;
const debug = {
  evolutions: () => page.evaluate(() => window.__gameDebug.evolutions()),
  combat: () => page.evaluate(() => window.__gameDebug.combat()),
  start: async () => {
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
  jump: async (n) => {
    await page.evaluate((wave) => window.__gameDebug.jumpToWave(wave), n);
    await page.evaluate(() => window.__gameDebug.setIncidentsAuto(false));
    await page.evaluate(() => window.__gameDebug.holdWaveSpawns());
    await page.evaluate(() => window.__gameDebug.clearEnemies());
    await page.evaluate(() => window.__gameDebug.setPlayerPos(0, 0));
    if (fireLocked) await page.evaluate(() => window.__gameDebug.lockFire(true));
  },
  pause: () => page.evaluate(() => window.__gameDebug.pause()),
  pick: (i = 0) => page.evaluate((idx) => window.__gameDebug.pickUpgrade(idx), i),
  setUpgrade: (key, level) => page.evaluate(([k, n]) => window.__gameDebug.setUpgradeLevel(k, n), [key, level]),
  applyUpgrade: (key) => page.evaluate((k) => window.__gameDebug.applyUpgrade(k), key),
  unlockEvolution: (id) => page.evaluate((evo) => window.__gameDebug.unlockEvolution(evo), id),
  equip: (id) => page.evaluate((weapon) => window.__gameDebug.equipWeapon(weapon), id),
  lockFire: async (locked) => {
    fireLocked = locked;
    await page.evaluate((on) => window.__gameDebug.lockFire(on), locked);
  },
  setPlayer: (x, z) => page.evaluate(([px, pz]) => window.__gameDebug.setPlayerPos(px, pz), [x, z]),
  clearEnemies: () => page.evaluate(() => window.__gameDebug.clearEnemies()),
  holdSpawns: () => page.evaluate(() => window.__gameDebug.holdWaveSpawns()),
  stun: (duration = 30) => page.evaluate((sec) => window.__gameDebug.stunEnemies(sec), duration),
  spawn: (kind, x, z) => page.evaluate(([k, sx, sz]) => window.__gameDebug.spawnEnemyAt(k, sx, sz), [kind, x, z]),
  setEnemyHp: (index, hp) => page.evaluate(([i, n]) => window.__gameDebug.setEnemyHp(i, n), [index, hp]),
  setEnemyPos: (index, x, z) => page.evaluate(([i, x, z]) => window.__gameDebug.setEnemyPos(i, x, z), [index, x, z]),
  clearAnchors: () => page.evaluate(() => window.__gameDebug.clearEnemyAnchors()),
  openUpgrades: (keys) => page.evaluate((list) => window.__gameDebug.openUpgradeSelection(list), keys),
};

async function waitUntil(predicate, timeoutMs, label) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const result = await predicate();
    if (result) return result;
    await page.waitForTimeout(40);
  }
  const evo = await debug.evolutions().catch(() => null);
  const combat = await debug.combat().catch(() => null);
  fail(`timeout waiting for ${label}; evo=${JSON.stringify(evo)} combat=${JSON.stringify({
    state: combat?.state,
    weapon: combat?.equippedWeapon,
    active: combat?.activeEvolution,
    bullets: combat?.bulletCount,
    enemies: combat?.enemies,
    zones: combat?.burningZones,
  })}`);
}

async function captureShot(name) {
  const dir = await resolveShotDir();
  await page.waitForTimeout(180);
  await page.screenshot({ path: join(dir, name), type: "png" });
}

function evolutionOf(snap, id) {
  return snap.evolutions.find((evo) => evo.id === id);
}

async function pinEnemies(positions) {
  for (let i = 0; i < positions.length; i++) {
    await debug.setEnemyPos(i, positions[i].x, positions[i].z);
    await debug.setEnemyHp(i, TANK_HP);
  }
}

async function spawnTank(x, z) {
  const spawned = await debug.spawn(K_NULL, 18, 18);
  assert(spawned, `failed to spawn enemy at (${x}, ${z})`);
  const combat = await debug.combat();
  const index = combat.enemies.length - 1;
  await debug.setEnemyHp(index, TANK_HP);
  await debug.setEnemyPos(index, x, z);
  return index;
}

async function startPin(positions) {
  await page.evaluate((pts) => {
    if (window.__evolutionPin) clearInterval(window.__evolutionPin);
    window.__evolutionPin = setInterval(() => {
      pts.forEach((pos, index) => window.__gameDebug.setEnemyPos(index, pos.x, pos.z));
    }, 16);
  }, positions);
}

async function stopPin() {
  await page.evaluate(() => {
    if (window.__evolutionPin) {
      clearInterval(window.__evolutionPin);
      window.__evolutionPin = null;
    }
  });
}

async function resetArena() {
  await stopPin();
  await debug.lockFire(true);
  await debug.holdSpawns();
  await debug.clearEnemies();
  await debug.clearAnchors();
  await debug.setPlayer(0, 0);
  await page.evaluate(() => window.__gameDebug.clearPickups());
}

async function waitForHud() {
  await waitUntil(async () => (await page.locator("[data-evo-hud='true']").count()) > 0, 2500, "evolution HUD");
}

function bulletAngles(bullets) {
  return bullets
    .filter((b) => !b.fromDrone && Math.hypot(b.vx, b.vz) > 1)
    .map((b) => Math.atan2(b.vx, b.vz));
}

function maxAngleGap(angles) {
  if (angles.length < 2) return Math.PI * 2;
  const sorted = angles.map((a) => (a + Math.PI * 2) % (Math.PI * 2)).sort((a, b) => a - b);
  let maxGap = 0;
  for (let i = 0; i < sorted.length; i++) {
    const next = i === sorted.length - 1 ? sorted[0] + Math.PI * 2 : sorted[i + 1];
    maxGap = Math.max(maxGap, next - sorted[i]);
  }
  return maxGap;
}

function coversCircle(bullets) {
  const angles = bulletAngles(bullets);
  return angles.length >= 8 && maxAngleGap(angles) < Math.PI / 2;
}

async function hudEvolution() {
  return page.evaluate(() => {
    const el = document.querySelector("[data-evo-hud='true']");
    if (!el) return null;
    return {
      unlocked: el.getAttribute("data-evo-unlocked") === "true",
      kicker: el.querySelector(".hud-evolution-kicker")?.textContent ?? "",
      label: el.querySelector("strong")?.textContent ?? "",
    };
  });
}

async function upgradeCards() {
  return page.evaluate(() => [...document.querySelectorAll(".upgrade-card")].map((card) => ({
    key: card.getAttribute("data-upgrade-key"),
    towards: card.getAttribute("data-towards-evolution") === "true",
    unlocks: card.getAttribute("data-unlocks-evolution") === "true",
    hint: card.querySelector("[data-evo-hint='true']")?.textContent ?? "",
  })));
}

async function weaponDockEvolved(weaponId) {
  return page.evaluate((id) => {
    const slot = document.querySelector(`[data-weapon-slot='${id}']`);
    if (!slot) return null;
    return {
      evolved: slot.getAttribute("data-evolved") === "true",
      badge: !!slot.querySelector(".weapon-evo-badge"),
    };
  }, weaponId);
}

// --- Unlock thresholds for all 5 pairs ---
await debug.start();
await debug.lockFire(true);
let evo = await debug.evolutions();
assert(evo.unlocked.length === 0, `fresh run should start with no evolutions, got ${JSON.stringify(evo.unlocked)}`);

for (const pair of PAIRS) {
  await debug.equip(pair.weaponId);
  await debug.setUpgrade(pair.upgradeKey, pair.maxLevel - 1);
  evo = await debug.evolutions();
  const locked = evolutionOf(evo, pair.id);
  assert(locked && locked.unlocked === false, `${pair.id} must stay locked at ${pair.upgradeKey} ${pair.maxLevel - 1}, got ${JSON.stringify(locked)}`);
  assert(locked.level === pair.maxLevel - 1, `${pair.id} progress should be ${pair.maxLevel - 1}, got ${locked.level}`);
  assert(evo.active !== pair.id, `${pair.id} must not be active before unlock`);

  await debug.setUpgrade(pair.upgradeKey, pair.maxLevel);
  evo = await debug.evolutions();
  const opened = evolutionOf(evo, pair.id);
  assert(opened && opened.unlocked === true, `${pair.id} must unlock at ${pair.upgradeKey} ${pair.maxLevel}, got ${JSON.stringify(opened)}`);
  assert(opened.active === true, `${pair.id} should be active while ${pair.weaponId} is equipped`);
  assert(evo.active === pair.id, `active evolution should be ${pair.id}, got ${evo.active}`);
}

await debug.start();
await debug.lockFire(true);

// Unlock while another weapon is equipped, then activate by switching
await debug.equip("macro");
await debug.setUpgrade("freeze", 3);
evo = await debug.evolutions();
assert(evo.unlocked.includes("staticAnalyzer"), "laser evolution should unlock even while macro is equipped");
assert(evo.active !== "staticAnalyzer", "laser evolution must stay inactive while macro is equipped");
assert(evolutionOf(evo, "staticAnalyzer").active === false, "staticAnalyzer.active should be false on macro");
await debug.equip("laser");
evo = await debug.evolutions();
assert(evo.active === "staticAnalyzer", `switching to laser should activate staticAnalyzer, got ${evo.active}`);
assert(evolutionOf(evo, "staticAnalyzer").active === true, "staticAnalyzer should become active on laser");

await debug.equip("laser");
await debug.setUpgrade("rockets", 3);
evo = await debug.evolutions();
assert(evo.unlocked.includes("canaryDeploy"), "plasma evolution should unlock while laser is equipped");
assert(evo.active === "staticAnalyzer", "laser should remain the active evolution until plasma is equipped");
await debug.equip("plasma");
evo = await debug.evolutions();
assert(evo.active === "canaryDeploy", `switching to plasma should activate canaryDeploy, got ${evo.active}`);

// --- Combat: Статический анализатор ---
await debug.start();
await debug.lockFire(true);
await debug.equip("laser");
await debug.setUpgrade("freeze", 3);
await resetArena();
const freezeLine = [{ x: 0, z: 6 }, { x: 0, z: 9 }, { x: 0, z: 12 }];
for (const pos of freezeLine) await spawnTank(pos.x, pos.z);
await debug.lockFire(false);
await waitUntil(async () => {
  await pinEnemies(freezeLine);
  const combat = await debug.combat();
  return combat.enemies.length >= 3 && combat.enemies.every((enemy) => enemy.freezeTimer > 0.4);
}, 4000, "laser evolution freeze on hit enemies");
let combat = await debug.combat();
assert(combat.activeEvolution === "staticAnalyzer", "staticAnalyzer should be active during freeze test");
assert(combat.enemies.every((enemy) => enemy.freezeTimer > 0.4), `all laser-hit enemies should be frozen, got ${JSON.stringify(combat.enemies)}`);
await captureShot("evolution_static_analyzer.png");

await debug.lockFire(true);
await debug.equip("macro");
await resetArena();
await debug.setUpgrade("freeze", 0);
evo = await debug.evolutions();
assert(evo.unlocked.includes("staticAnalyzer"), "staticAnalyzer should stay unlocked after freeze is set back to 0 for the deactivation check");
const freezeOff = [{ x: 0, z: 6 }];
await spawnTank(0, 6);
await debug.lockFire(false);
await waitUntil(async () => {
  await debug.setEnemyPos(0, freezeOff[0].x, freezeOff[0].z);
  const current = await debug.combat();
  return current.enemies[0] && current.enemies[0].hp < TANK_HP;
}, 4000, "macro hits enemy after switching off laser");
combat = await debug.combat();
assert(combat.equippedWeapon === "macro", "weapon should be macro after switch");
assert(combat.activeEvolution !== "staticAnalyzer", "staticAnalyzer must deactivate after switching off laser");
assert((combat.enemies[0]?.freezeTimer ?? 0) <= 0.05, `switching off laser must stop guaranteed freeze, freezeTimer=${combat.enemies[0]?.freezeTimer}`);

// --- Combat: Канареечный деплой ---
await debug.start();
await debug.lockFire(true);
await debug.equip("plasma");
await debug.setUpgrade("rockets", 3);
await resetArena();
await spawnTank(0, 7);
await debug.lockFire(false);
await waitUntil(async () => {
  await debug.setEnemyPos(0, 0, 7);
  await debug.setEnemyHp(0, TANK_HP);
  return (await debug.combat()).burningZones.length > 0;
}, 5000, "plasma volley burning zone");
combat = await debug.combat();
assert(combat.burningZones.length > 0, "canary evolution should leave a burning zone");
const zone = combat.burningZones[0];
assert(Math.abs(zone.radius - 3) < 0.05, `burning zone radius should be ~3, got ${zone.radius}`);
await debug.lockFire(true);
await debug.clearEnemies();
await spawnTank(zone.x, zone.z);
const hpBeforeZone = (await debug.combat()).enemies[0].hp;
await waitUntil(async () => {
  const current = await debug.combat();
  const enemy = current.enemies[0];
  if (!enemy) return false;
  await debug.setEnemyPos(0, zone.x, zone.z);
  return enemy.hp < hpBeforeZone - 8;
}, 2500, "enemy inside burning zone loses HP");
combat = await debug.combat();
assert(combat.enemies[0].hp < hpBeforeZone, `enemy in burning zone should lose HP, before=${hpBeforeZone} after=${combat.enemies[0].hp}`);
await captureShot("evolution_canary_zone.png");

await debug.equip("macro");
await waitUntil(async () => (await debug.combat()).burningZones.length === 0, 4000, "old canary zones expire");
await resetArena();
await spawnTank(0, 7);
await debug.lockFire(false);
await page.waitForTimeout(700);
await debug.lockFire(true);
combat = await debug.combat();
assert(combat.equippedWeapon === "macro", "should be on macro for canary deactivation");
assert(combat.activeEvolution !== "canaryDeploy", "canaryDeploy must deactivate after switching off plasma");
assert(combat.burningZones.length === 0, `macro fire must not create burning zones, got ${JSON.stringify(combat.burningZones)}`);

// Pause freezes burning zone timers
await debug.equip("plasma");
await resetArena();
await spawnTank(0, 7);
await debug.lockFire(false);
await waitUntil(async () => (await debug.combat()).burningZones.length > 0, 5000, "burning zone before pause");
await debug.lockFire(true);
await debug.pause();
combat = await debug.combat();
assert(combat.state === "paused", `expected paused, got ${combat.state}`);
const pausedLife = combat.burningZones[0].life;
const pausedTick = combat.burningZones[0].tickCd;
await page.waitForTimeout(1100);
combat = await debug.combat();
assert(combat.state === "paused", `expected paused, got ${combat.state}`);
assert(combat.burningZones.length > 0, "burning zone should remain while paused");
assert(Math.abs(combat.burningZones[0].life - pausedLife) < 0.001, `paused zone life moved from ${pausedLife} to ${combat.burningZones[0].life}`);
assert(Math.abs(combat.burningZones[0].tickCd - pausedTick) < 0.001, `paused zone tick moved from ${pausedTick} to ${combat.burningZones[0].tickCd}`);
await debug.pause();
await page.waitForTimeout(400);
combat = await debug.combat();
assert(combat.state === "playing", `expected playing after resume, got ${combat.state}`);
assert(combat.burningZones[0].life < pausedLife - 0.15, `zone timer should resume after pause, before=${pausedLife} after=${combat.burningZones[0].life}`);

// --- Combat: Rubber Duck Debugging ---
await debug.start();
await debug.lockFire(true);
await debug.equip("void");
await debug.setUpgrade("ducks", 4);
await resetArena();
await spawnTank(3.3, 0);
await spawnTank(5.75, 0);
await debug.stun();
await startPin([{ x: 3.3, z: 0 }, { x: 5.75, z: 0 }]);
combat = await debug.combat();
assert(combat.enemies.length === 2, `duck test should have exactly 2 enemies, got ${combat.enemies.length}`);
await waitUntil(async () => {
  const current = await debug.combat();
  return current.ducks.length === 4 && current.enemies.length === 2;
}, 2500, "ducks and two enemies ready");
const neighborHpBefore = (await debug.combat()).enemies[1].hp;
await waitUntil(async () => {
  const current = await debug.combat();
  if (current.enemies.length < 2) return false;
  await debug.setEnemyHp(0, TANK_HP);
  return current.enemies[1].hp < neighborHpBefore - 10;
}, 5000, "duck blast damages nearby enemy");
combat = await debug.combat();
assert(combat.activeEvolution === "rubberDuckDebugging", "rubberDuckDebugging should be active on void");
assert(combat.enemies[1].hp < neighborHpBefore, `nearby enemy should take duck AoE damage, before=${neighborHpBefore} after=${combat.enemies[1].hp}`);
await captureShot("evolution_rubber_duck.png");
await stopPin();

await debug.equip("laser");
await resetArena();
await spawnTank(3.3, 0);
await spawnTank(5.75, 0);
await debug.stun();
await startPin([{ x: 3.3, z: 0 }, { x: 5.75, z: 0 }]);
combat = await debug.combat();
assert(combat.enemies.length === 2, `duck deactivation should have exactly 2 enemies, got ${combat.enemies.length}`);
const neighborHpNoEvo = combat.enemies[1].hp;
const contactHpNoEvo = combat.enemies[0].hp;
await waitUntil(async () => {
  const current = await debug.combat();
  if (current.enemies.length < 2) return false;
  return current.enemies[0].hp < contactHpNoEvo - 5;
}, 5000, "duck still hits contact enemy without void equipped");
await page.waitForTimeout(400);
combat = await debug.combat();
assert(combat.activeEvolution !== "rubberDuckDebugging", "rubberDuckDebugging must deactivate after switching off void");
assert(Math.abs(combat.enemies[1].hp - neighborHpNoEvo) < 1, `nearby enemy must not take duck AoE after switching off void, before=${neighborHpNoEvo} after=${combat.enemies[1].hp}`);
await stopPin();

// --- Combat: Распределённая трассировка ---
await debug.start();
await debug.lockFire(true);
await debug.equip("rail");
await debug.setUpgrade("drones", 3);
await resetArena();
await spawnTank(0, 10);
await spawnTank(6, 8);
await spawnTank(-6, 8);
await debug.lockFire(false);
combat = await waitUntil(async () => {
  await debug.setEnemyPos(0, 0, 10);
  await debug.setEnemyPos(1, 6, 8);
  await debug.setEnemyPos(2, -6, 8);
  const current = await debug.combat();
  return current.bullets.some((bullet) => bullet.isBranch) ? current : false;
}, 6000, "rail beam branches through a companion drone");
assert(combat.activeEvolution === "distributedTracing", "distributedTracing should be active on rail");
assert(combat.bullets.some((bullet) => bullet.isBranch), "rail evolution should spawn branch beams");
assert(combat.drones.length === 3, `rail evolution needs 3 companion drones, got ${combat.drones.length}`);
await captureShot("evolution_distributed_tracing.png");

await debug.lockFire(true);
await debug.equip("macro");
await resetArena();
await spawnTank(0, 10);
await spawnTank(6, 8);
await debug.lockFire(false);
await page.waitForTimeout(900);
combat = await debug.combat();
assert(combat.activeEvolution !== "distributedTracing", "distributedTracing must deactivate after switching off rail");
assert(!combat.bullets.some((bullet) => bullet.isBranch), "switching off rail must stop branch beams");

// --- Combat: Автодополнение ---
await debug.start();
await debug.lockFire(true);
await debug.equip("macro");
await debug.setUpgrade("multishot", 4);
await resetArena();
await spawnTank(0, 8);
await debug.lockFire(false);
combat = await waitUntil(async () => {
  const current = await debug.combat();
  return coversCircle(current.bullets) ? current : false;
}, 2500, "macro evolution circular volley");
assert(combat.activeEvolution === "autocomplete", "autocomplete should be active on macro");
assert(coversCircle(combat.bullets), `autocomplete volley should cover 360°, bullets=${combat.bullets.length} gap=${maxAngleGap(bulletAngles(combat.bullets)).toFixed(2)}`);
await captureShot("evolution_autocomplete.png");

await debug.lockFire(true);
await page.waitForTimeout(250);
await debug.equip("laser");
await resetArena();
await spawnTank(0, 8);
await debug.lockFire(false);
await waitUntil(async () => (await debug.combat()).bulletCount > 0, 2000, "laser fire after switching off macro");
combat = await debug.combat();
assert(combat.activeEvolution !== "autocomplete", "autocomplete must deactivate after switching off macro");
assert(!coversCircle(combat.bullets), `laser fire must not keep the circular macro volley, bullets=${combat.bulletCount}`);

// --- Upgrade choice screen DOM ---
await debug.start();
await debug.lockFire(true);
await debug.equip("laser");
await debug.setUpgrade("freeze", 1);
await debug.openUpgrades(["freeze", "damage", "speed"]);
await waitUntil(async () => (await page.locator(".upgrade-card").count()) === 3, 2000, "upgrade cards");
let cards = await upgradeCards();
let freezeCard = cards.find((card) => card.key === "freeze");
assert(freezeCard?.towards === true, `paired freeze card should be marked towards evolution, got ${JSON.stringify(cards)}`);
assert(freezeCard.unlocks === false, "freeze at level 1 should not yet unlock the evolution");
assert(freezeCard.hint.includes("К эволюции: Статический анализатор"), `progress hint mismatch: ${freezeCard.hint}`);
assert(cards.filter((card) => card.key !== "freeze").every((card) => !card.towards && !card.hint), "non-paired cards must not show evolution hints");
await captureShot("evolution_upgrade_progress_hint.png");

await debug.setUpgrade("freeze", 2);
await debug.openUpgrades(["freeze", "damage", "speed"]);
await waitUntil(async () => (await page.locator(".upgrade-card").count()) === 3, 2000, "unlock-ready upgrade cards");
cards = await upgradeCards();
freezeCard = cards.find((card) => card.key === "freeze");
assert(freezeCard?.towards === true && freezeCard.unlocks === true, `freeze card at max-1 should be unlock-ready, got ${JSON.stringify(freezeCard)}`);
assert(freezeCard.hint.includes("Откроет эволюцию: Статический анализатор"), `unlock-ready hint mismatch: ${freezeCard.hint}`);
await captureShot("evolution_upgrade_unlock_hint.png");

await debug.pick(0);
evo = await debug.evolutions();
assert(evo.unlocked.includes("staticAnalyzer"), "picking the max freeze card should unlock staticAnalyzer");
await debug.lockFire(true);
await debug.holdSpawns();
await debug.clearEnemies();
await debug.openUpgrades(["freeze", "damage", "speed"]);
await waitUntil(async () => (await page.locator(".upgrade-card").count()) === 3, 2000, "upgrade cards after unlock");
cards = await upgradeCards();
freezeCard = cards.find((card) => card.key === "freeze");
assert(freezeCard && freezeCard.towards === false && freezeCard.unlocks === false && !freezeCard.hint, `hint must disappear after unlock, got ${JSON.stringify(freezeCard)}`);
await debug.pick(1);

// Hint follows currently equipped weapon
await debug.start();
await debug.lockFire(true);
await debug.equip("plasma");
await debug.setUpgrade("rockets", 1);
await debug.openUpgrades(["rockets", "freeze", "speed"]);
await waitUntil(async () => (await page.locator(".upgrade-card").count()) === 3, 2000, "plasma upgrade cards");
cards = await upgradeCards();
assert(cards.find((card) => card.key === "rockets")?.hint.includes("К эволюции: Канареечный деплой"), `plasma paired card should show canary hint, got ${JSON.stringify(cards)}`);
assert(!cards.find((card) => card.key === "freeze")?.towards, "freeze card must not be marked while plasma is equipped");
await debug.pick(1);

// --- Combat HUD DOM ---
await debug.start();
await debug.lockFire(true);
await debug.equip("laser");
await debug.setUpgrade("freeze", 1);
await waitForHud();
let hud = await hudEvolution();
assert(hud && hud.unlocked === false, `HUD should show evolution progress, got ${JSON.stringify(hud)}`);
assert(hud.kicker.includes("До эволюции"), `HUD kicker should be progress, got ${hud.kicker}`);
assert(hud.label.includes("Карантин на проде") && hud.label.includes("1 / 3"), `HUD progress label mismatch: ${hud.label}`);
assert((await weaponDockEvolved("laser"))?.evolved === false, "laser dock slot should not be evolved yet");

await debug.setUpgrade("freeze", 3);
await waitUntil(async () => (await hudEvolution())?.unlocked === true, 2000, "HUD unlocked evolution");
hud = await hudEvolution();
assert(hud.kicker.includes("Эволюция открыта"), `HUD kicker should mark unlock, got ${hud.kicker}`);
assert(hud.label.includes("Статический анализатор"), `HUD should show evolution name, got ${hud.label}`);
let dock = await weaponDockEvolved("laser");
assert(dock?.evolved === true && dock.badge === true, `laser dock should show evolved badge, got ${JSON.stringify(dock)}`);
await debug.equip("macro");
await waitUntil(async () => (await hudEvolution())?.label.includes("Полный залп") || (await hudEvolution())?.unlocked === false, 2000, "HUD follows equipped weapon");
hud = await hudEvolution();
assert(hud.unlocked === false, `macro HUD should show progress while laser evolution is merely unlocked, got ${JSON.stringify(hud)}`);
dock = await weaponDockEvolved("laser");
assert(dock?.evolved === true && dock.badge === true, "evolved badge should stay on laser even when it is not equipped");
await captureShot("evolution_hud_badge.png");

await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(250);
await debug.equip("laser");
await waitUntil(async () => (await page.locator(".mobile-weapon-switch").count()) > 0, 2500, "mobile weapon switch");
const mobile = await page.evaluate(() => {
  const main = document.querySelector(".mw-main");
  const pip = document.querySelector(".mw-evo-pip[data-weapon='laser']");
  return {
    evolved: main?.getAttribute("data-evolved") === "true",
    badge: !!main?.querySelector(".weapon-evo-badge"),
    progress: main?.querySelector("[data-evo-progress='true']")?.textContent ?? "",
    pipEvolved: pip?.getAttribute("data-evolved") === "true",
  };
});
assert(mobile.evolved && mobile.badge, `mobile switch should mark evolved laser, got ${JSON.stringify(mobile)}`);
assert(mobile.progress.includes("Эволюция открыта"), `mobile progress should show unlocked evolution, got ${mobile.progress}`);
assert(mobile.pipEvolved, "mobile evolution pip should mark laser as evolved");
await page.setViewportSize({ width: 960, height: 540 });
await page.waitForTimeout(200);

// --- Restart and menu reset ---
await debug.start();
await debug.lockFire(true);
await debug.equip("plasma");
await debug.setUpgrade("rockets", 3);
await resetArena();
await spawnTank(0, 7);
await debug.lockFire(false);
await waitUntil(async () => (await debug.combat()).burningZones.length > 0, 5000, "burning zone before restart");
evo = await debug.evolutions();
assert(evo.unlocked.includes("canaryDeploy"), "canary should be unlocked before restart");
await debug.start();
evo = await debug.evolutions();
combat = await debug.combat();
assert(evo.unlocked.length === 0, `restart should clear unlocked evolutions, got ${JSON.stringify(evo.unlocked)}`);
assert(combat.burningZones.length === 0, `restart should clear burning zones, got ${JSON.stringify(combat.burningZones)}`);
assert(combat.activeEvolution == null, "restart should clear the active evolution");

await debug.equip("plasma");
await debug.setUpgrade("rockets", 3);
await resetArena();
await spawnTank(0, 7);
await debug.lockFire(false);
await waitUntil(async () => (await debug.combat()).burningZones.length > 0, 5000, "burning zone before menu");
await debug.title();
evo = await debug.evolutions();
combat = await debug.combat();
assert(evo.unlocked.length === 0, `menu exit should clear unlocked evolutions, got ${JSON.stringify(evo.unlocked)}`);
assert(combat.burningZones.length === 0, `menu exit should clear burning zones, got ${JSON.stringify(combat.burningZones)}`);
assert((await page.locator("[data-evo-hud='true']").count()) === 0, "evolution HUD should hide in the menu");

if (consoleErrors.length) fail(`console error(s): ${consoleErrors[0]}`);

await browser.close();
server.close();
console.log("VERIFY EVOLUTIONS OK: unlocks, combat effects, HUD hints, pause, and reset passed");
