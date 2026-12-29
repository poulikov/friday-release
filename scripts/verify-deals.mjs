/**
 * Runtime check for «Сделка с техдолгом» (#44 wallet + #45 rules + #46 HUD):
 * token wallet, deal spawn cadence, skip, all 4 deal effects, reroll, UI,
 * mobile layout, restart/menu reset, and pause freeze.
 *
 * Usage: npm run build && node scripts/verify-deals.mjs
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
  console.error("VERIFY DEALS FAIL: no build output, run `npm run build` first");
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
  console.error("VERIFY DEALS FAIL:", msg);
  server.close();
  process.exit(1);
};

const assert = (cond, msg) => { if (!cond) fail(msg); };

const DEAL_IDS = ["untested", "legacyCrutch", "fridayEvening", "prodCredit"];
const DEAL_COPY = {
  untested: { name: "Задеплоить без тестов", benefit: "+40% урона", cost: "-20 к максимальному HP" },
  legacyCrutch: { name: "Легаси-костыль", benefit: "дополнительный рывок", cost: "+1 элитный враг на каждой 5-й волне" },
  fridayEvening: { name: "Выкатить в пятницу вечером", benefit: "удвоенный дроп токенов", cost: "перегревы стоек появляются вдвое чаще" },
  prodCredit: { name: "Кредит у прода", benefit: "сразу 2 апгрейда", cost: "через 2 волны приходит усиленная волна «Проценты по долгу»" },
};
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
  window.__fridayGame.resetCareerProgress();
  window.__dealKeepAlive = setInterval(() => {
    const g = window.__fridayGame;
    if (!g) return;
    g.invuln = 8;
    g.hitStop = 0;
    if (g.hp < 20) g.hp = g.maxHp;
  }, 150);
});

let fireLocked = true;
const debug = {
  deals: () => page.evaluate(() => window.__gameDebug.deals()),
  combat: () => page.evaluate(() => window.__gameDebug.combat()),
  clearLastShot: () => page.evaluate(() => window.__gameDebug.clearLastPlayerShotDamage()),
  incident: () => page.evaluate(() => window.__gameDebug.incident()),
  start: async () => {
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
    if (holdSpawns) await page.evaluate(() => window.__gameDebug.holdWaveSpawns());
    if (clearEnemies) await page.evaluate(() => window.__gameDebug.clearEnemies());
    await page.evaluate(() => window.__gameDebug.clearPickups());
    await page.evaluate(() => window.__gameDebug.setPlayerPos(0, 0));
    if (fireLocked) await page.evaluate(() => window.__gameDebug.lockFire(true));
  },
  pause: () => page.evaluate(() => window.__gameDebug.pause()),
  pick: (i = 0) => page.evaluate((idx) => window.__gameDebug.pickUpgrade(idx), i),
  clearWave: () => page.evaluate(() => window.__gameDebug.clearWave()),
  setWallet: (n) => page.evaluate((count) => window.__gameDebug.setTokenWallet(count), n),
  takeDeal: (id) => page.evaluate((deal) => window.__gameDebug.takeDeal(deal), id),
  openDeal: (id) => page.evaluate((deal) => window.__gameDebug.openDealUpgrade(deal), id),
  openUpgrades: (keys) => page.evaluate((list) => window.__gameDebug.openUpgradeSelection(list), keys),
  reroll: () => page.evaluate(() => window.__gameDebug.rerollUpgrades()),
  spawnPickup: (kind, x, z, value) => page.evaluate(([k, px, pz, v]) => window.__gameDebug.spawnPickup(k, px, pz, v), [kind, x, z, value]),
  setHotfix: (v) => page.evaluate((n) => window.__gameDebug.setHotfix(n), v),
  setHp: (hp, maxHp) => page.evaluate(([h, m]) => window.__gameDebug.setHp(h, m), [hp, maxHp]),
  lockFire: async (locked) => {
    fireLocked = locked;
    await page.evaluate((on) => window.__gameDebug.lockFire(on), locked);
  },
  setPlayer: (x, z) => page.evaluate(([px, pz]) => window.__gameDebug.setPlayerPos(px, pz), [x, z]),
  clearEnemies: () => page.evaluate(() => window.__gameDebug.clearEnemies()),
  clearPickups: () => page.evaluate(() => window.__gameDebug.clearPickups()),
  holdSpawns: () => page.evaluate(() => window.__gameDebug.holdWaveSpawns()),
  spawn: (kind, x, z) => page.evaluate(([k, sx, sz]) => window.__gameDebug.spawnEnemyAt(k, sx, sz), [kind, x, z]),
  setEnemyHp: (index, hp) => page.evaluate(([i, n]) => window.__gameDebug.setEnemyHp(i, n), [index, hp]),
  setEnemyPos: (index, x, z) => page.evaluate(([i, x, z]) => window.__gameDebug.setEnemyPos(i, x, z), [index, x, z]),
  tryDash: () => page.evaluate(() => window.__gameDebug.tryDash()),
  dashCharges: () => page.evaluate(() => window.__gameDebug.dashCharges()),
  champions: () => page.evaluate(() => window.__gameDebug.championCount()),
  activateVent: (x, z, r) => page.evaluate(([vx, vz, vr]) => window.__gameDebug.activateVent(vx, vz, vr), [x, z, r]),
  triggerIncident: (type) => page.evaluate((t) => window.__gameDebug.triggerIncident(t), type),
  completeIncident: () => page.evaluate(() => window.__gameDebug.completeIncident()),
};

async function waitUntil(predicate, timeoutMs, label) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const result = await predicate();
    if (result) return result;
    await page.waitForTimeout(40);
  }
  const snap = await debug.deals().catch(() => null);
  const combat = await debug.combat().catch(() => null);
  const shotsFired = await page.evaluate(() => window.__fridayGame?.snapshot?.().stats?.shotsFired ?? null).catch(() => null);
  fail(`timeout waiting for ${label}; deals=${JSON.stringify(snap)} combat=${JSON.stringify(combat && { state: combat.state, bullets: combat.bulletCount, enemies: combat.enemies, weapon: combat.equippedWeapon, px: combat.px, pz: combat.pz, shotsFired })}`);
}

async function captureShot(name) {
  const dir = await resolveShotDir();
  await page.waitForTimeout(180);
  await page.screenshot({ path: join(dir, name), type: "png" });
}

function dealCards(snap) {
  return (snap.choiceCards ?? []).filter((card) => card.kind === "deal");
}

function upgradeCards(snap) {
  return (snap.choiceCards ?? []).filter((card) => card.kind === "upgrade");
}

function cardSignature(snap) {
  return (snap.choiceCards ?? []).map((card) => (
    card.kind === "deal" ? `deal:${card.deal.id}` : `upgrade:${card.upgrade.key}`
  )).join("|");
}

async function pickRegular() {
  const snap = await debug.deals();
  const idx = snap.choiceCards.findIndex((card) => card.kind === "upgrade");
  assert(idx >= 0, `expected a regular upgrade card, got ${JSON.stringify(snap.choiceCards)}`);
  await debug.pick(idx);
}

async function pickDeal(id) {
  const snap = await debug.deals();
  const idx = snap.choiceCards.findIndex((card) => card.kind === "deal" && (!id || card.deal.id === id));
  assert(idx >= 0, `expected deal card ${id ?? ""}, got ${JSON.stringify(snap.choiceCards)}`);
  await debug.pick(idx);
}

async function waitForUpgradeDom() {
  await waitUntil(async () => (await page.locator(".upgrade-card").count()) === 3, 2500, "three upgrade cards");
}

async function passGateIfNeeded() {
  const gate = await page.evaluate(() => window.__gameDebug.gate?.());
  if (!gate?.gatePhase) return;
  await page.evaluate(() => window.__gameDebug.enterGate("coffeeRoom"));
}

async function waitForPlaying() {
  await waitUntil(async () => (await debug.deals()).state === "playing", 2500, "playing state");
  await passGateIfNeeded();
}

async function collectPickup(kind, value = 15) {
  await debug.setPlayer(0, 0);
  await debug.clearPickups();
  const spawned = await debug.spawnPickup(kind, 0, 0, value);
  assert(spawned, `failed to spawn pickup kind=${kind}`);
  await waitUntil(async () => (await debug.deals()).pickupCount === 0, 2500, `pickup kind=${kind} collected`);
}

async function playerBulletDamage() {
  // Read the damage recorded at fire time. A live bullet is a race on slow CI:
  // macro shots can spawn, hit, and disappear within one or two long frames.
  const targetZ = 16;
  await debug.lockFire(true);
  await debug.holdSpawns();
  await debug.setPlayer(0, 0);
  let spawned = null;
  for (let attempt = 0; attempt < 8; attempt++) {
    await debug.clearEnemies();
    spawned = await debug.spawn(K_NULL, 0, targetZ);
    if (spawned) break;
  }
  assert(spawned, "failed to spawn a target for the projectile damage check");
  await debug.setEnemyHp(0, TANK_HP);
  await debug.setEnemyPos(0, 0, targetZ);
  await waitUntil(async () => (await debug.combat()).enemies.length > 0, 2500, "projectile target spawned");
  await debug.clearLastShot();
  await debug.lockFire(false);
  const damage = await waitUntil(async () => {
    await debug.lockFire(false);
    if ((await debug.combat()).enemies.length === 0) {
      await debug.spawn(K_NULL, 0, targetZ);
      await debug.setEnemyHp(0, TANK_HP);
      await debug.setEnemyPos(0, 0, targetZ);
    }
    const shotDamage = (await debug.combat()).lastPlayerShotDamage;
    return shotDamage > 0 ? shotDamage : false;
  }, 8000, "player projectile");
  await debug.lockFire(true);
  return damage;
}

async function waitDashReady() {
  await waitUntil(async () => {
    const snap = await debug.deals();
    return snap.dashTimer <= 0.01;
  }, 1500, "dash animation finished");
}

async function ventTimerOnWave(wave) {
  return page.evaluate((n) => {
    window.__gameDebug.jumpToWave(n);
    window.__gameDebug.setIncidentsAuto(false);
    return window.__gameDebug.deals().ventSpawnTimer;
  }, wave);
}

// --- Wallet: shard +1 token, score and hotfix stay; coffee does not change wallet ---
await debug.start();
await debug.setHotfix(10);
let snap = await debug.deals();
const walletBeforeShard = snap.wallet;
const scoreBeforeShard = snap.score;
const hotfixBeforeShard = snap.hotfix;
await collectPickup(0, 15);
snap = await debug.deals();
assert(snap.wallet === walletBeforeShard + 1, `shard pickup should add 1 token, before=${walletBeforeShard} after=${snap.wallet}`);
assert(snap.score > scoreBeforeShard, `shard pickup should still grant score, before=${scoreBeforeShard} after=${snap.score}`);
assert(snap.hotfix > hotfixBeforeShard + 1.4, `shard pickup should still grant hotfix, before=${hotfixBeforeShard} after=${snap.hotfix}`);
const walletAfterShard = snap.wallet;
await collectPickup(1, 0);
snap = await debug.deals();
assert(snap.wallet === walletAfterShard, `coffee pickup must not change the token wallet, before=${walletAfterShard} after=${snap.wallet}`);

// --- Spawn cadence, skip, bonus screen ---
await debug.start();
await debug.jump(2);
await debug.clearWave();
await waitUntil(async () => (await debug.deals()).state === "upgrade", 2500, "upgrade after even wave 2");
snap = await debug.deals();
assert(dealCards(snap).length === 1, `even wave 2 should offer exactly 1 deal card, got ${JSON.stringify(snap.choiceCards)}`);
assert(upgradeCards(snap).length === 2, `even wave deal screen should keep 2 regular cards, got ${JSON.stringify(snap.choiceCards)}`);
await waitForUpgradeDom();
assert((await page.locator("[data-deal-card='true']").count()) === 1, "DOM should show exactly one deal card after an even wave");
const offeredAfterEven = dealCards(snap)[0].deal.id;
await pickRegular();
snap = await debug.deals();
assert(snap.takenDeals.length === 0, `picking a regular card should skip the deal for free, taken=${JSON.stringify(snap.takenDeals)}`);
assert(snap.state === "playing", `skipping a deal should resume play, got ${snap.state}`);

await debug.start();
await debug.jump(1);
await debug.clearWave();
await waitUntil(async () => (await debug.deals()).state === "upgrade", 2500, "upgrade after odd wave 1");
snap = await debug.deals();
assert(dealCards(snap).length === 0, `odd wave 1 should not offer a deal, got ${JSON.stringify(snap.choiceCards)}`);
assert((await page.locator("[data-deal-card='true']").count()) === 0, "DOM should hide deal cards after an odd wave");
await pickRegular();

await debug.start();
await debug.jump(2);
await debug.triggerIncident("service");
await debug.completeIncident();
snap = await debug.incident();
assert(snap.bonusUpgradeQueued === true, "service success should queue a bonus upgrade");
await debug.clearWave();
await waitUntil(async () => (await debug.deals()).state === "upgrade", 2500, "regular upgrade after service");
snap = await debug.deals();
assert(snap.bonusUpgradeQueued === true, "bonus pick should stay queued on the regular screen");
assert(dealCards(snap).length === 1, "regular even-wave screen after service may still offer a deal");
await pickRegular();
await waitUntil(async () => (await debug.deals()).bonusUpgradePick === true, 2500, "bonus upgrade screen");
snap = await debug.deals();
assert(dealCards(snap).length === 0, `bonus upgrade screen must not offer a deal, got ${JSON.stringify(snap.choiceCards)}`);
assert((await page.locator("[data-bonus-upgrade='true']").count()) === 1, "bonus upgrade badge should be visible");
assert((await page.locator("[data-deal-card='true']").count()) === 0, "bonus upgrade DOM must not show a deal card");
await pickRegular();
await waitForPlaying();

// --- untested: +40% projectile damage, -20 max HP ---
await debug.start();
await page.evaluate(() => window.__fridayGame.resetCareerProgress());
await debug.start();
const damageBefore = await playerBulletDamage();
snap = await debug.deals();
const maxHpBeforeUntested = snap.maxHp;
await debug.openDeal("untested");
await waitForUpgradeDom();
await pickDeal("untested");
await waitForPlaying();
snap = await debug.deals();
assert(snap.takenDeals.includes("untested"), "untested deal should be recorded after the card pick");
assert(snap.maxHp === maxHpBeforeUntested - 20, `untested should reduce max HP by 20, before=${maxHpBeforeUntested} after=${snap.maxHp}`);
const damageAfter = await playerBulletDamage();
assert(Math.abs(damageAfter - damageBefore * 1.4) < 0.05, `untested should raise projectile damage by 40%, before=${damageBefore} after=${damageAfter}`);

// --- legacyCrutch: two dashes, +1 elite on wave multiple of 5 ---
await debug.start();
await debug.jump(5, { clearEnemies: false });
const elitesWithoutCrutch = await debug.champions();
await debug.start();
await debug.openDeal("legacyCrutch");
await pickDeal("legacyCrutch");
await waitForPlaying();
snap = await debug.deals();
assert(snap.takenDeals.includes("legacyCrutch"), "legacyCrutch should be taken");
assert(snap.dashMaxCharges === 2, `legacyCrutch should grant 2 dash charges, got ${snap.dashMaxCharges}`);
assert((await debug.dashCharges()) === 2, `legacyCrutch should start with 2 ready dashes, got ${await debug.dashCharges()}`);
await debug.tryDash();
assert((await debug.dashCharges()) === 1, `first dash should leave 1 charge, got ${await debug.dashCharges()}`);
await waitDashReady();
await debug.tryDash();
assert((await debug.dashCharges()) === 0, `second consecutive dash should consume the extra charge, got ${await debug.dashCharges()}`);
snap = await debug.deals();
assert(snap.dashCooldown > 0.2, `cooldown should start after the last dash charge, cooldown=${snap.dashCooldown}`);
await waitDashReady();
await debug.tryDash();
assert((await debug.dashCharges()) === 0, "a third dash must wait for cooldown");

await debug.jump(5, { clearEnemies: false });
snap = await debug.deals();
assert(snap.championCount === elitesWithoutCrutch + 1, `legacyCrutch should add 1 elite on wave 5, without=${elitesWithoutCrutch} with=${snap.championCount}`);

// --- fridayEvening: 2x shards, halved overheat interval ---
await debug.start();
await debug.clearPickups();
await debug.spawnPickup(0, 8, 8, 15);
snap = await debug.deals();
assert(snap.pickupCount === 1, `without fridayEvening one shard spawn should create 1 pickup, got ${snap.pickupCount}`);
await debug.clearPickups();
await debug.spawnPickup(1, 8, 8, 0);
snap = await debug.deals();
assert(snap.pickupCount === 1 && snap.pickups[0].kind === 1, "coffee spawn should stay a single pickup");

await debug.start();
const ventTimerBefore = await ventTimerOnWave(3);
assert(ventTimerBefore > 1, `wave 3 vent timer should be armed, got ${ventTimerBefore}`);

await debug.start();
await debug.openDeal("fridayEvening");
await pickDeal("fridayEvening");
await waitForPlaying();
await debug.clearPickups();
await debug.spawnPickup(0, 8, 8, 15);
snap = await debug.deals();
assert(snap.pickupCount === 2, `fridayEvening should double shard drops, got ${snap.pickupCount}`);
assert(snap.pickups.every((pickup) => pickup.kind === 0), "doubled drops should stay shards");
await debug.clearPickups();
await debug.spawnPickup(1, 8, 8, 0);
snap = await debug.deals();
assert(snap.pickupCount === 1 && snap.pickups[0].kind === 1, "fridayEvening must not double coffee");

const ventTimerAfter = await ventTimerOnWave(3);
assert(Math.abs(ventTimerAfter - ventTimerBefore * 0.5) < 0.05, `fridayEvening should halve the overheat interval, before=${ventTimerBefore} after=${ventTimerAfter}`);

// --- prodCredit: 2 extra regular picks, payback 2 waves later ---
await debug.start();
await debug.jump(2);
await debug.clearWave();
await waitUntil(async () => (await debug.deals()).state === "upgrade", 2500, "upgrade before credit");
await debug.openDeal("prodCredit");
await waitForUpgradeDom();
await pickDeal("prodCredit");
await waitUntil(async () => (await debug.deals()).creditUpgradePicksRemaining === 2, 2500, "first credit upgrade pick");
snap = await debug.deals();
assert(snap.state === "upgrade", "prodCredit should open the first extra upgrade pick immediately");
assert(dealCards(snap).length === 0, "credit extra picks must not offer a deal card");
assert(snap.takenDeals.includes("prodCredit"), "prodCredit should be recorded");
assert(snap.debts[0]?.paybackWave === 4, `credit taken after wave 2 should pay back on wave 4, got ${JSON.stringify(snap.debts)}`);
await pickRegular();
await waitUntil(async () => (await debug.deals()).creditUpgradePicksRemaining === 1, 2500, "second credit upgrade pick");
snap = await debug.deals();
assert(snap.state === "upgrade" && dealCards(snap).length === 0, "second credit pick should stay a regular upgrade screen");
await pickRegular();
await waitForPlaying();
snap = await debug.deals();
assert(snap.wave === 3, `after two credit picks the run should continue on wave 3, got ${snap.wave}`);
assert(snap.creditUpgradePicksRemaining === 0, "credit extra picks should be spent");

await debug.jump(3);
await debug.clearWave();
await waitUntil(async () => (await debug.deals()).state === "upgrade", 2500, "upgrade after wave 3");
await pickRegular();
await waitForPlaying();
snap = await debug.deals();
assert(snap.wave === 4, `payback should arrive on wave 4, got ${snap.wave}`);
assert(snap.waveQuota === Math.round((18 + 4 * 7) * 1.3), `payback wave quota should be +30%, got ${snap.waveQuota}`);
assert(snap.championCount >= 2, `regular payback wave should spawn +2 elites, got ${snap.championCount}`);
assert(snap.debts[0]?.applied === true, "payback debt should be marked applied on wave 4");

// --- Taken deal is never offered again ---
await debug.start();
await debug.openDeal("untested");
await pickDeal("untested");
await waitForPlaying();
for (const wave of [4, 6, 8]) {
  await debug.jump(wave);
  await debug.clearWave();
  await waitUntil(async () => (await debug.deals()).state === "upgrade", 2500, `upgrade after wave ${wave}`);
  snap = await debug.deals();
  const offered = dealCards(snap)[0];
  assert(offered, `wave ${wave} should still offer a remaining deal`);
  assert(offered.deal.id !== "untested", `taken untested deal must not be offered again, got ${offered.deal.id}`);
  assert(!snap.takenDeals.includes(offered.deal.id), "offered deal must not already be taken");
  await pickRegular();
  await waitForPlaying();
}
await debug.takeDeal("legacyCrutch");
await debug.takeDeal("fridayEvening");
await debug.takeDeal("prodCredit");
snap = await debug.deals();
assert(snap.takenDeals.length === 4, `all 4 deals should be taken, got ${JSON.stringify(snap.takenDeals)}`);
await debug.jump(12);
await debug.clearWave();
await waitUntil(async () => (await debug.deals()).state === "upgrade", 2500, "upgrade after all deals taken");
snap = await debug.deals();
assert(dealCards(snap).length === 0, `no deal should be offered after all 4 are taken, got ${JSON.stringify(snap.choiceCards)}`);
await pickRegular();

// --- Queued bonus pick survives prodCredit on a regular screen ---
await debug.start();
await debug.jump(2);
await debug.triggerIncident("service");
await debug.completeIncident();
await debug.clearWave();
await waitUntil(async () => (await debug.deals()).state === "upgrade", 2500, "regular screen with queued bonus");
snap = await debug.deals();
assert(snap.bonusUpgradeQueued === true, "bonus upgrade should be queued before taking credit");
await debug.openDeal("prodCredit");
await pickDeal("prodCredit");
await waitUntil(async () => (await debug.deals()).creditUpgrade === true, 2500, "credit extra pick with queued bonus");
snap = await debug.deals();
assert(snap.bonusUpgradeQueued === true, "queued bonus must survive taking prodCredit");
assert(dealCards(snap).length === 0, "credit extra pick must not show a deal");
await pickRegular();
await waitUntil(async () => (await debug.deals()).creditUpgradePicksRemaining === 1, 2500, "second credit pick with queued bonus");
snap = await debug.deals();
assert(snap.bonusUpgradeQueued === true, "queued bonus must survive the first credit pick");
await pickRegular();
await waitUntil(async () => (await debug.deals()).bonusUpgradePick === true, 2500, "bonus pick after credit");
snap = await debug.deals();
assert(snap.state === "upgrade" && snap.wave === 2, `bonus pick should stay on wave 2, got ${JSON.stringify({ state: snap.state, wave: snap.wave })}`);
assert(dealCards(snap).length === 0, "preserved bonus screen must not offer a deal");
assert((await page.locator("[data-bonus-upgrade='true']").count()) === 1, "preserved bonus screen should show the bonus badge");
await pickRegular();
await waitForPlaying();
snap = await debug.deals();
assert(snap.wave === 3 && snap.bonusUpgradeQueued === false && snap.bonusUpgradePick === false, "after the preserved bonus pick the run should advance to wave 3");

// --- Reroll: 15 then 25, cards change, score stays, deficit fails, reset on new screen ---
await debug.start();
await debug.setWallet(50);
await debug.openDeal("untested");
await waitForUpgradeDom();
snap = await debug.deals();
const scoreBeforeReroll = snap.score;
const cardsBeforeReroll = cardSignature(snap);
assert(snap.rerollCost === 15, `first reroll should cost 15, got ${snap.rerollCost}`);
assert(snap.rerollAvailable === true, "reroll should be available with 50 tokens");
await debug.reroll();
snap = await debug.deals();
assert(snap.wallet === 35, `first reroll should spend 15 tokens, wallet=${snap.wallet}`);
assert(snap.spent === 15, `spent tokens should be 15 after the first reroll, spent=${snap.spent}`);
assert(snap.rerollCost === 25, `second reroll should cost 25, got ${snap.rerollCost}`);
assert(snap.score === scoreBeforeReroll, `reroll must not decrease score, before=${scoreBeforeReroll} after=${snap.score}`);
if (cardSignature(snap) === cardsBeforeReroll) {
  await debug.setWallet(50);
  await debug.openDeal("untested");
  snap = await debug.deals();
  const retryBefore = cardSignature(snap);
  await debug.reroll();
  snap = await debug.deals();
  assert(cardSignature(snap) !== retryBefore, `reroll should change cards, before=${retryBefore} after=${cardSignature(snap)}`);
  assert(snap.wallet === 35 && snap.rerollCost === 25, "retried first reroll should still spend 15 and raise cost to 25");
}
assert(dealCards(snap).length === 1, "reroll on a deal screen should keep offering one deal");
const cardsBeforeSecond = cardSignature(snap);
await debug.setWallet(35);
await debug.reroll();
snap = await debug.deals();
assert(snap.wallet === 10, `second reroll should spend 25 tokens, wallet=${snap.wallet}`);
assert(snap.rerollCost === 35, `third reroll cost should be 35, got ${snap.rerollCost}`);
assert(snap.score === scoreBeforeReroll, "second reroll must not decrease score");
if (cardSignature(snap) === cardsBeforeSecond) {
  await debug.setWallet(35);
  const retrySecondBefore = cardSignature(await debug.deals());
  await debug.reroll();
  snap = await debug.deals();
  assert(cardSignature(snap) !== retrySecondBefore, "second reroll should change cards");
  assert(snap.wallet === 10, `retried second reroll should still leave 10 tokens, wallet=${snap.wallet}`);
}
const cardsBeforeFail = cardSignature(snap);
await debug.setWallet(10);
await debug.reroll();
snap = await debug.deals();
assert(snap.wallet === 10, `insufficient tokens must not spend, wallet=${snap.wallet}`);
assert(cardSignature(snap) === cardsBeforeFail, "failed reroll must leave cards unchanged");
assert(snap.rerollAvailable === false, "reroll should be unavailable on token deficit");
await waitForUpgradeDom();
assert(await page.locator("[data-reroll='true']").isDisabled(), "reroll button should disable on token deficit");
await pickRegular();
await waitForPlaying();
await debug.jump(4);
await debug.clearWave();
await waitUntil(async () => (await debug.deals()).state === "upgrade", 2500, "new upgrade screen after rerolls");
snap = await debug.deals();
assert(snap.rerollCost === 15, `reroll cost should reset to 15 on a new screen, got ${snap.rerollCost}`);
assert(snap.rerollCount === 0, `reroll count should reset on a new screen, got ${snap.rerollCount}`);
await pickRegular();

// --- UI and responsive check ---
await debug.start();
await debug.setWallet(20);
await debug.openDeal("untested");
await waitForUpgradeDom();
const dealUi = await page.evaluate(() => {
  const card = document.querySelector("[data-deal-card='true']");
  return {
    id: card?.getAttribute("data-deal-id") ?? "",
    title: card?.querySelector("h3")?.textContent ?? "",
    badge: card?.querySelector(".deal-badge")?.textContent ?? "",
    benefit: card?.querySelector("[data-deal-benefit='true']")?.textContent ?? "",
    cost: card?.querySelector("[data-deal-cost='true']")?.textContent ?? "",
    rerollCost: document.querySelector("[data-reroll-cost='true']")?.textContent ?? "",
    rerollAvailable: document.querySelector("[data-reroll='true']")?.getAttribute("data-reroll-available"),
    wallet: document.querySelector("[data-token-wallet='true']")?.textContent ?? "",
  };
});
assert(dealUi.id === "untested", `deal card id mismatch: ${JSON.stringify(dealUi)}`);
assert(dealUi.badge.includes("Сделка с техдолгом"), `deal card should show the deal heading, got ${dealUi.badge}`);
assert(dealUi.title.includes(DEAL_COPY.untested.name), `deal card should show the deal name, got ${dealUi.title}`);
assert(dealUi.benefit.includes(DEAL_COPY.untested.benefit), `deal card should show the benefit, got ${dealUi.benefit}`);
assert(dealUi.cost.includes(DEAL_COPY.untested.cost), `deal card should show the cost, got ${dealUi.cost}`);
assert(dealUi.rerollCost === "15", `reroll button should show cost 15, got ${dealUi.rerollCost}`);
assert(dealUi.rerollAvailable === "true", "reroll button should be enabled with 20 tokens");
assert(dealUi.wallet === "20", `upgrade wallet should show 20, got ${dealUi.wallet}`);
await captureShot("deal_upgrade_card.png");

await debug.setWallet(4);
await waitUntil(async () => (await page.locator("[data-reroll='true']").getAttribute("data-reroll-available")) === "false", 2000, "reroll disabled on deficit");
assert(await page.locator("[data-reroll='true']").isDisabled(), "reroll button should disable when tokens are insufficient");
assert((await page.locator("[data-reroll-deficit='true']").count()) === 1, "deficit hint should appear when tokens are insufficient");

await pickRegular();
await waitForPlaying();
await debug.setWallet(7);
await waitUntil(async () => (await page.locator("[data-hud-tokens='true'] strong").textContent()) === "7", 2000, "HUD token wallet");
const hudWallet = await page.evaluate(() => {
  const tokens = document.querySelector("[data-hud-tokens='true']");
  const score = document.querySelector(".score-number");
  return {
    tokensText: tokens?.textContent ?? "",
    scoreText: score?.textContent ?? "",
    tokensInsideScore: !!(score && tokens && score.contains(tokens)),
  };
});
assert(hudWallet.tokensText.includes("Токены") && hudWallet.tokensText.includes("7"), `combat HUD should show the token wallet, got ${hudWallet.tokensText}`);
assert(!hudWallet.tokensInsideScore, "token wallet must be separate from the score number");
assert(hudWallet.scoreText.length > 0, "score should remain visible next to the wallet");

await debug.takeDeal("legacyCrutch");
await waitUntil(async () => (await page.locator("[data-hud-deal='legacyCrutch']").count()) === 1, 2000, "taken deal in combat HUD");
await debug.pause();
await waitUntil(async () => (await debug.deals()).state === "paused", 2000, "pause screen");
assert((await page.locator("[data-pause-deal='legacyCrutch']").count()) === 1, "pause screen should list the taken deal");
const pauseDeal = await page.locator("[data-pause-deal='legacyCrutch']").textContent();
assert(pauseDeal.includes(DEAL_COPY.legacyCrutch.name), `pause deal should show the name, got ${pauseDeal}`);
assert(pauseDeal.includes(DEAL_COPY.legacyCrutch.benefit), `pause deal should show the benefit, got ${pauseDeal}`);
assert(pauseDeal.includes("элитный"), `pause deal should show the cost, got ${pauseDeal}`);
await captureShot("deal_pause_hud.png");
await debug.pause();
await waitForPlaying();

await debug.openDeal("fridayEvening");
await waitForUpgradeDom();
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(250);
await waitForUpgradeDom();
assert((await page.locator("[data-deal-card='true']").count()) === 1, "mobile upgrade screen should show the deal card");
assert((await page.locator("[data-reroll='true']").count()) === 1, "mobile upgrade screen should show the reroll button");
const mobile = await page.evaluate(() => {
  const deal = document.querySelector("[data-deal-card='true']");
  const reroll = document.querySelector("[data-reroll='true']");
  const cards = document.querySelector(".upgrade-cards");
  return {
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    bodyOverflowX: document.body.scrollWidth - document.body.clientWidth,
    dealVisible: !!deal && deal.getBoundingClientRect().width > 0,
    rerollVisible: !!reroll && reroll.getBoundingClientRect().width > 0,
    cardsWidth: cards?.getBoundingClientRect().width ?? 0,
    viewport: window.innerWidth,
  };
});
assert(mobile.overflowX <= 1, `mobile upgrade screen must not overflow horizontally, overflow=${mobile.overflowX}`);
assert(mobile.bodyOverflowX <= 1, `mobile body must not overflow horizontally, overflow=${mobile.bodyOverflowX}`);
assert(mobile.dealVisible && mobile.rerollVisible, `mobile deal card and reroll button should be visible, got ${JSON.stringify(mobile)}`);
assert(mobile.cardsWidth <= 390, `mobile cards should fit the 390px viewport, width=${mobile.cardsWidth}`);
await captureShot("deal_upgrade_mobile.png");
await page.setViewportSize({ width: 960, height: 540 });
await page.waitForTimeout(200);
await pickRegular();

// --- Reset and pause ---
await debug.start();
await debug.setWallet(22);
await debug.takeDeal("untested");
await debug.takeDeal("prodCredit");
snap = await debug.deals();
assert(snap.wallet === 22 && snap.takenDeals.length === 2, "setup before reset should keep wallet and deals");
assert(snap.debts[0]?.paybackWave > 0, "credit debt should be armed before reset");
await debug.start();
snap = await debug.deals();
assert(snap.wallet === 0, `restart should reset the token wallet, got ${snap.wallet}`);
assert(snap.takenDeals.length === 0, `restart should reset taken deals, got ${JSON.stringify(snap.takenDeals)}`);
assert(snap.debts.length === 0, `restart should reset credit debt, got ${JSON.stringify(snap.debts)}`);
assert(snap.spent === 0, `restart should reset spent tokens, got ${snap.spent}`);

await debug.setWallet(18);
await debug.takeDeal("fridayEvening");
await debug.takeDeal("prodCredit");
await debug.title();
snap = await debug.deals();
assert(snap.wallet === 0, `menu exit should reset the token wallet, got ${snap.wallet}`);
assert(snap.takenDeals.length === 0, `menu exit should reset taken deals, got ${JSON.stringify(snap.takenDeals)}`);
assert(snap.debts.length === 0, `menu exit should reset credit debt, got ${JSON.stringify(snap.debts)}`);
assert((await page.locator("[data-hud-tokens='true']").count()) === 0, "token wallet HUD should hide in the menu");

await debug.start();
await debug.takeDeal("fridayEvening");
await debug.jump(3, { holdSpawns: false });
await debug.activateVent(6, 0, 3);
await waitUntil(async () => (await debug.deals()).vents.length > 0, 2000, "overheat vent before pause");
await debug.pause();
snap = await debug.deals();
assert(snap.state === "paused", `expected paused, got ${snap.state}`);
const pausedVentTimer = snap.vents[0].timer;
const pausedSpawnTimer = snap.ventSpawnTimer;
await page.waitForTimeout(1100);
snap = await debug.deals();
assert(snap.state === "paused", `expected paused, got ${snap.state}`);
assert(snap.vents.length > 0, "overheat vent should remain while paused");
assert(Math.abs(snap.vents[0].timer - pausedVentTimer) < 0.001, `paused overheat timer moved from ${pausedVentTimer} to ${snap.vents[0].timer}`);
assert(Math.abs(snap.ventSpawnTimer - pausedSpawnTimer) < 0.001, `paused overheat spawn timer moved from ${pausedSpawnTimer} to ${snap.ventSpawnTimer}`);
await debug.pause();
await waitUntil(async () => (await debug.deals()).state === "playing", 2000, "resume after pause");
await page.waitForTimeout(400);
snap = await debug.deals();
assert(snap.vents[0].timer < pausedVentTimer - 0.15, `overheat timer should resume after pause, before=${pausedVentTimer} after=${snap.vents[0]?.timer}`);

if (consoleErrors.length) fail(`console error(s): ${consoleErrors[0]}`);

await browser.close();
server.close();
console.log("VERIFY DEALS OK: wallet, spawn cadence, deal effects, reroll, HUD, pause, and reset passed");
