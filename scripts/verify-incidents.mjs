/**
 * Runtime check for incidents (#28 framework + #29 playable mechanics + #30 HUD/audio):
 * scheduler, auto-trigger, three objectives, rewards, penalty, 3D cleanup, pause freeze,
 * HUD banner, off-screen indicator, start/success/fail banners and SFX.
 *
 * Usage: npm run build && node scripts/verify-incidents.mjs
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
  console.error("VERIFY INCIDENTS FAIL: no build output — run `npm run build` first");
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

const fail = (msg) => {
  console.error("VERIFY INCIDENTS FAIL:", msg);
  server.close();
  process.exit(1);
};

const assert = (cond, msg) => { if (!cond) fail(msg); };

await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const browser = await chromium.launch({
  headless: true,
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
  window.__incidentKeepAlive = setInterval(() => {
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
  incident: () => page.evaluate(() => window.__gameDebug.incident()),
  jump: async (n) => {
    await page.evaluate((wave) => window.__gameDebug.jumpToWave(wave), n);
    if (fireLocked) await page.evaluate(() => window.__gameDebug.lockFire(true));
  },
  start: async () => {
    await page.evaluate(() => window.__gameDebug.startRun());
    if (fireLocked) await page.evaluate(() => window.__gameDebug.lockFire(true));
  },
  title: () => page.evaluate(() => window.__gameDebug.backToTitle()),
  auto: (on) => page.evaluate((enabled) => window.__gameDebug.setIncidentsAuto(enabled), on),
  trigger: (type) => page.evaluate((t) => window.__gameDebug.triggerIncident(t), type),
  complete: () => page.evaluate(() => window.__gameDebug.completeIncident()),
  failIncident: () => page.evaluate(() => window.__gameDebug.failIncident()),
  clearWave: () => page.evaluate(() => window.__gameDebug.clearWave()),
  pick: (i = 0) => page.evaluate((idx) => window.__gameDebug.pickUpgrade(idx), i),
  kills: (n) => page.evaluate((k) => window.__gameDebug.setKillsInWave(k), n),
  vent: (x, z, r) => page.evaluate(([vx, vz, vr]) => window.__gameDebug.activateVent(vx, vz, vr), [x, z, r]),
  spawn: () => page.evaluate(() => window.__gameDebug.pickIncidentSpawn()),
  champions: () => page.evaluate(() => window.__gameDebug.championCount()),
  pause: () => page.evaluate(() => window.__gameDebug.pause()),
  gameOver: () => page.evaluate(() => window.__gameDebug.gameOver()),
  victory: () => page.evaluate(() => window.__gameDebug.victory()),
  setPlayer: (x, z) => page.evaluate(([px, pz]) => window.__gameDebug.setPlayerPos(px, pz), [x, z]),
  clearEnemies: () => page.evaluate(() => window.__gameDebug.clearEnemies()),
  setHotfix: (v) => page.evaluate((n) => window.__gameDebug.setHotfix(n), v),
  setHp: (hp, maxHp) => page.evaluate(([h, m]) => window.__gameDebug.setHp(h, m), [hp, maxHp]),
  setMagnet: (lvl) => page.evaluate((n) => window.__gameDebug.setMagnet(n), lvl),
  lockFire: async (locked) => {
    fireLocked = locked;
    await page.evaluate((on) => window.__gameDebug.lockFire(on), locked);
  },
  hotfix: () => page.evaluate(() => window.__gameDebug.hotfix()),
};

async function waitUntil(predicate, timeoutMs, label) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await predicate()) return;
    await page.waitForTimeout(50);
  }
  const last = await debug.incident().catch(() => null);
  fail(`timeout waiting for ${label}; last=${JSON.stringify(last)}`);
}

async function parkAwayFromIncident() {
  const snap = await debug.incident();
  const awayX = snap.spawnX >= 0 ? -18 : 18;
  const awayZ = snap.spawnZ >= 0 ? -18 : 18;
  await debug.setPlayer(awayX, awayZ);
}

async function captureShot(name) {
  const dir = await resolveShotDir();
  await page.waitForTimeout(180);
  await page.screenshot({ path: join(dir, name), type: "png" });
}

function meshCount(snap) {
  return snap.meshCount ?? 0;
}

// Wave 1: no incident scheduled
await debug.start();
await debug.lockFire(true);
await page.waitForTimeout(200);
let snap = await debug.incident();
assert(snap.wave === 1, `expected wave 1, got ${snap.wave}`);
assert(snap.phase === "idle" && snap.type === null, `wave 1 should not schedule an incident, got ${JSON.stringify(snap)}`);
assert(meshCount(snap) === 0, `wave 1 should have no incident meshes, count=${meshCount(snap)}`);
assert(snap.hud === null, "wave 1 snapshot must not expose an incident HUD");
assert((await page.locator("[data-incident-hud='true']").count()) === 0, "wave 1 must not show the incident HUD banner");

// Wave 2: exactly one incident scheduled, auto-trigger enabled
await debug.jump(2);
snap = await debug.incident();
assert(snap.wave === 2, `expected wave 2, got ${snap.wave}`);
assert(snap.phase === "scheduled", `wave 2 should schedule an incident, got ${snap.phase}`);
assert(["service", "pipeline", "deploy"].includes(snap.type), `unexpected incident type ${snap.type}`);
assert(snap.delay >= 6 && snap.delay <= 8, `delay should be 6–8s, got ${snap.delay}`);
assert(snap.autoEnabled === true, "normal runs must auto-trigger incidents now that mechanics are playable");

// Boss waves skip incidents, including endless multiples of 5
for (const wave of [5, 10, 15]) {
  await debug.jump(wave);
  snap = await debug.incident();
  assert(snap.wave === wave, `expected wave ${wave}, got ${snap.wave}`);
  assert(snap.phase === "idle" && snap.type === null, `boss wave ${wave} should skip incidents, got ${JSON.stringify(snap)}`);
  await page.waitForTimeout(250);
  snap = await debug.incident();
  assert(snap.phase === "idle" && snap.type === null, `boss wave ${wave} must stay incident-free, got ${JSON.stringify(snap)}`);
  assert(snap.hud === null, `boss wave ${wave} snapshot must not expose an incident HUD`);
  assert((await page.locator("[data-incident-hud='true']").count()) === 0, `boss wave ${wave} must not show the incident HUD banner`);
}

// Regular endless wave still schedules
await debug.jump(16);
snap = await debug.incident();
assert(snap.phase === "scheduled", `wave 16 should schedule an incident, got ${snap.phase}`);

// Spawn radius and vent avoidance
await debug.jump(3);
await debug.vent(0, 0, 3);
await debug.vent(8, -6, 3);
for (let i = 0; i < 40; i++) {
  const point = await debug.spawn();
  assert(point.radius <= 18.0001, `spawn radius ${point.radius} exceeds 18`);
  const vents = [{ x: 0, z: 0, r: 3 }, { x: 8, z: -6, r: 3 }];
  for (const v of vents) {
    const gap = Math.hypot(point.x - v.x, point.z - v.z);
    assert(gap >= v.r + 4.2 - 1e-6, `spawn (${point.x.toFixed(2)}, ${point.z.toFixed(2)}) overlaps vent at (${v.x}, ${v.z}), gap=${gap.toFixed(2)}`);
  }
}

await debug.trigger("service");
snap = await debug.incident();
assert(snap.phase === "active" && snap.type === "service", `debug trigger failed: ${JSON.stringify(snap)}`);
assert(snap.spawnRadius <= 18.0001, `triggered spawn radius ${snap.spawnRadius} exceeds 18`);
assert(snap.timer > 17 && snap.timer <= 18, `service timer should start at 18s, got ${snap.timer}`);
assert(meshCount(snap) > 0, "service incident should spawn 3D zone meshes");
await parkAwayFromIncident();

// Pause freezes the incident timer
await debug.pause();
snap = await debug.incident();
assert(snap.state === "paused", `expected paused, got ${snap.state}`);
const timerBeforePause = snap.timer;
await page.waitForTimeout(1200);
snap = await debug.incident();
assert(snap.state === "paused", `expected paused, got ${snap.state}`);
assert(Math.abs(snap.timer - timerBeforePause) < 0.001, `paused timer moved from ${timerBeforePause} to ${snap.timer}`);
await debug.pause();
await page.waitForTimeout(400);
snap = await debug.incident();
assert(snap.state === "playing", `expected playing after resume, got ${snap.state}`);
assert(snap.timer < timerBeforePause - 0.2, `timer should resume after pause, before=${timerBeforePause} after=${snap.timer}`);

// 30% quota trigger happens before the 6–8s delay
await debug.jump(2);
await debug.auto(true);
snap = await debug.incident();
assert(snap.phase === "scheduled", "wave 2 should be scheduled before quota trigger");
const quotaNeed = Math.ceil(snap.waveQuota * 0.3);
await debug.kills(quotaNeed);
await waitUntil(async () => (await debug.incident()).phase === "active", 1500, "quota trigger");
snap = await debug.incident();
assert(snap.waveElapsed < 6, `quota trigger should fire before 6s, elapsed=${snap.waveElapsed}`);
assert(snap.spawnRadius <= 18.0001, `quota-trigger spawn radius ${snap.spawnRadius} exceeds 18`);
assert(meshCount(snap) > 0, "auto-triggered incident should create 3D meshes");

// Time trigger: still scheduled before 6s, active by 8.5s
await debug.jump(2);
await debug.auto(true);
await waitUntil(async () => {
  await debug.kills(0);
  const current = await debug.incident();
  return current.waveElapsed >= 5.0;
}, 30000, "wave elapsed 5s");
snap = await debug.incident();
assert(snap.phase === "scheduled", `incident should still be scheduled before 6s, got ${snap.phase} at ${snap.waveElapsed}`);
await waitUntil(async () => {
  await debug.kills(0);
  return (await debug.incident()).phase === "active";
}, 20000, "time trigger");
snap = await debug.incident();
assert(snap.waveElapsed >= 5.9 && snap.waveElapsed <= 8.6, `time trigger elapsed ${snap.waveElapsed} outside 6–8s window`);

// Bonus upgrade: service success queues a second pick on the same wave
await debug.jump(2);
await debug.trigger("service");
await debug.complete();
snap = await debug.incident();
assert(snap.phase === "completed" && snap.bonusUpgradeQueued === true, `service success should queue bonus upgrade, got ${JSON.stringify(snap)}`);
assert(meshCount(snap) === 0, "completed service incident should remove 3D meshes");
await debug.clearWave();
snap = await debug.incident();
assert(snap.state === "upgrade" && snap.wave === 2, `expected upgrade screen on wave 2, got ${JSON.stringify(snap)}`);
assert(snap.bonusUpgradePick === false, "first upgrade pick should not be marked as bonus yet");
await debug.pick(0);
snap = await debug.incident();
assert(snap.state === "upgrade" && snap.wave === 2, `bonus pick must stay on wave 2, got ${JSON.stringify(snap)}`);
assert(snap.bonusUpgradePick === true, "second upgrade screen should be flagged as bonus");
const bonusBadge = await page.locator("[data-bonus-upgrade='true']").count();
assert(bonusBadge === 1, "upgrade screen should show the bonus badge");
await debug.pick(0);
snap = await debug.incident();
assert(snap.state === "playing" && snap.wave === 3, `after bonus pick the run should advance to wave 3, got ${JSON.stringify(snap)}`);
assert(snap.bonusUpgradeQueued === false && snap.bonusUpgradePick === false, "bonus flags should clear after the extra pick");

// Consecutive normal waves should avoid repeating the previous type when possible
await debug.jump(2);
snap = await debug.incident();
const firstType = snap.type;
await debug.clearWave();
await debug.pick(0);
snap = await debug.incident();
assert(snap.wave === 3 && snap.phase === "scheduled", `expected scheduled incident on wave 3, got ${JSON.stringify(snap)}`);
assert(snap.type !== firstType, `wave 3 should avoid repeating previous type ${firstType}, got ${snap.type}`);

// Failure adds exactly one golden elite on wave 3
await debug.jump(2);
await debug.trigger("pipeline");
await debug.failIncident();
snap = await debug.incident();
assert(snap.phase === "failed" && snap.pendingElitePenalty === true, `fail should queue elite penalty, got ${JSON.stringify(snap)}`);
assert(meshCount(snap) === 0, "failed incident should remove 3D meshes");
await debug.clearWave();
snap = await page.evaluate(() => {
  window.__gameDebug.pickUpgrade(0);
  return window.__gameDebug.incident();
});
assert(snap.wave === 3 && snap.state === "playing", `expected wave 3 after penalty, got ${JSON.stringify(snap)}`);
assert(snap.elitePenaltyAppliedThisWave === true, "wave 3 should apply the pending elite penalty");
assert(snap.championCount >= 1, `wave 3 should spawn a penalty champion, count=${snap.championCount}`);
assert(snap.pendingElitePenalty === false, "penalty should be consumed on the next wave");

// Consecutive failure applies one elite to the following wave, without stacking
await debug.trigger("deploy");
await debug.failIncident();
await debug.clearWave();
await debug.pick(0);
snap = await debug.incident();
assert(snap.wave === 4, `expected wave 4, got ${snap.wave}`);
assert(snap.elitePenaltyAppliedThisWave === true, "consecutive failure should apply one elite to the next wave");

// Wave cleared while still scheduled: no penalty
await debug.jump(2);
snap = await debug.incident();
assert(snap.phase === "scheduled", "wave 2 should start scheduled");
await debug.clearWave();
snap = await debug.incident();
assert(snap.pendingElitePenalty === false, "clearing a wave before the incident spawns must not penalize");
snap = await page.evaluate(() => {
  window.__gameDebug.pickUpgrade(0);
  return window.__gameDebug.incident();
});
assert(snap.wave === 3, `expected wave 3, got ${snap.wave}`);
assert(snap.elitePenaltyAppliedThisWave === false, "no elite penalty after a scheduled-only wave clear");
assert(snap.championCount === 0, `wave 3 should have no champions without a penalty, count=${snap.championCount}`);

// Active incident leftover at wave clear fails and penalizes
await debug.jump(2);
await debug.trigger("deploy");
await debug.clearWave();
snap = await debug.incident();
assert(snap.phase === "failed" && snap.pendingElitePenalty === true, `wave clear with active incident should fail it, got ${JSON.stringify(snap)}`);
assert(meshCount(snap) === 0, "wave-clear failure should remove incident meshes");

// Timer expiration fails without ending the run
await debug.jump(2);
await debug.trigger("service");
await parkAwayFromIncident();
snap = await debug.incident();
assert(snap.phase === "active" && snap.state === "playing", "timer-fail setup should keep the run playing");
await waitUntil(async () => (await debug.incident()).phase === "failed", 70000, "incident timer expiration");
snap = await debug.incident();
assert(snap.state === "playing", "incident timeout must not end the run");
assert(snap.pendingElitePenalty === true, "incident timeout should queue the elite penalty");
assert(meshCount(snap) === 0, "timed-out incident should remove 3D meshes");

// Normal run: auto incidents spawn on wave 2+ after the delay window
await debug.jump(2);
snap = await debug.incident();
assert(snap.autoEnabled === true && snap.phase === "scheduled", "normal wave 2 should schedule with auto-trigger enabled");
await waitUntil(async () => (await debug.incident()).waveElapsed >= 8.5, 60000, "normal-run delay window");
snap = await debug.incident();
assert(snap.phase === "active", `normal run should auto-activate a playable incident, got ${snap.phase}`);
assert(meshCount(snap) > 0, "auto-activated incident should show 3D objects");

// --- #29 playable mechanics ---

// «Упавший сервис»: hold inside radius, pause on exit, success rewards
await debug.jump(2);
await debug.trigger("service");
await debug.clearEnemies();
snap = await debug.incident();
assert(Math.abs((snap.zoneRadius ?? 0) - 4.2) < 0.05, `service zone radius should be ~4.2, got ${snap.zoneRadius}`);
assert((snap.holdProgress ?? -1) === 0, `service hold should start at 0, got ${snap.holdProgress}`);
await debug.setPlayer(snap.spawnX, snap.spawnZ);
await captureShot("incident_service_zone.png");
await waitUntil(async () => (await debug.incident()).holdProgress >= 1.0, 10000, "service hold progress");
snap = await debug.incident();
assert(snap.phase === "active", "service should still be active after 1s of holding");
const held = snap.holdProgress;
await debug.setPlayer(snap.spawnX + 10, snap.spawnZ);
await page.waitForTimeout(700);
snap = await debug.incident();
assert(snap.phase === "active", "leaving the zone must not fail the service incident");
assert(snap.holdProgress >= held - 0.05, `leaving the zone must pause hold without reset, before=${held} after=${snap.holdProgress}`);
assert(snap.holdProgress < held + 0.25, `hold should not keep growing outside the zone, before=${held} after=${snap.holdProgress}`);
const pickupsBeforeService = snap.pickupCount ?? 0;
const scoreBeforeService = snap.score ?? 0;
await debug.setPlayer(snap.spawnX, snap.spawnZ);
await waitUntil(async () => (await debug.incident()).phase === "completed", 15000, "service hold complete");
snap = await debug.incident();
assert(snap.bonusUpgradeQueued === true, "service success should queue a bonus upgrade");
assert((snap.pickupCount ?? 0) > pickupsBeforeService || (snap.score ?? 0) > scoreBeforeService, `service success should award token shards, pickups ${pickupsBeforeService}->${snap.pickupCount} score ${scoreBeforeService}->${snap.score}`);
assert(meshCount(snap) === 0, "service success should clean up zone meshes");

// «Сломанный пайплайн»: stationary node, HP scale, mini spawns, weapon kill, hotfix reward
await debug.jump(2);
await debug.setPlayer(-18, -18);
await debug.trigger("pipeline");
await debug.clearEnemies();
await parkAwayFromIncident();
snap = await debug.incident();
assert(snap.phase === "active" && snap.type === "pipeline", `pipeline trigger failed: ${JSON.stringify(snap)}`);
assert(snap.timer > 19 && snap.timer <= 20, `pipeline timer should start at 20s, got ${snap.timer}`);
assert((snap.pipelineMaxHp ?? 0) > 0, `pipeline node should have HP, got ${snap.pipelineMaxHp}`);
assert(Math.abs((snap.pipelineHp ?? 0) - snap.pipelineMaxHp) < 0.01, "pipeline node should start at full HP");
const nodeX = snap.pipelineX;
const nodeZ = snap.pipelineZ;
const wave2Hp = snap.pipelineMaxHp;
await page.waitForTimeout(500);
snap = await debug.incident();
assert(Math.hypot((snap.pipelineX ?? 0) - nodeX, (snap.pipelineZ ?? 0) - nodeZ) < 0.05, "pipeline node must stay stationary");
const minisBefore = snap.miniCount ?? 0;
await waitUntil(async () => ((await debug.incident()).miniCount ?? 0) >= minisBefore + 2, 12000, "pipeline mini spawn");
snap = await debug.incident();
const spawned = (snap.miniCount ?? 0) - minisBefore;
assert(spawned >= 2 && spawned <= 3, `pipeline should spawn 2–3 mini bugs, spawned=${spawned}`);
await debug.setPlayer(snap.pipelineX, snap.pipelineZ + 5.5);
await captureShot("incident_pipeline_node.png");
await debug.setPlayer(-18, -18);

await debug.jump(4);
await debug.setPlayer(-18, -18);
await debug.trigger("pipeline");
await parkAwayFromIncident();
snap = await debug.incident();
const wave4Hp = snap.pipelineMaxHp;
const expectedScale = (1 + (4 - 1) * 0.21) / (1 + (2 - 1) * 0.21);
assert(wave4Hp > wave2Hp, `pipeline HP should grow with wave, wave2=${wave2Hp} wave4=${wave4Hp}`);
assert(Math.abs(wave4Hp / wave2Hp - expectedScale) < 0.08, `pipeline HP scale ${wave4Hp / wave2Hp} should follow enemy curve ${expectedScale}`);

await debug.jump(2);
await debug.lockFire(true);
await debug.setPlayer(-18, -18);
await debug.trigger("pipeline");
await debug.clearEnemies();
snap = await debug.incident();
assert(snap.phase === "active" && snap.type === "pipeline", `pipeline weapon setup failed: ${JSON.stringify(snap)}`);
await debug.setHotfix(12);
const pickupsBeforePipe = snap.pickupCount ?? 0;
const scoreBeforePipe = snap.score ?? 0;
const killsBeforePipe = snap.killsInWave;
await debug.lockFire(false);
await debug.setPlayer(snap.pipelineX, snap.pipelineZ + 3.2);
await waitUntil(async () => (await debug.incident()).phase === "completed", 28000, "pipeline destroyed by weapons");
await debug.lockFire(true);
snap = await debug.incident();
assert(snap.hotfix >= 99.9, `pipeline success should set hotfix to 100%, got ${snap.hotfix}`);
assert((snap.pickupCount ?? 0) > pickupsBeforePipe || (snap.score ?? 0) > scoreBeforePipe, "pipeline success should award token shards");
assert(snap.state === "playing" && snap.killsInWave < snap.waveQuota, `destroying the pipeline node must not clear the wave by itself, kills=${snap.killsInWave}/${snap.waveQuota}`);
assert(meshCount(snap) === 0, "destroyed pipeline node meshes should be cleaned up");

await debug.jump(2);
await debug.setPlayer(-18, -18);
await debug.trigger("pipeline");
await debug.clearEnemies();
snap = await debug.incident();
assert(snap.phase === "active" && snap.pipelineHp > 0, `pipeline hotfix setup failed: ${JSON.stringify(snap)}`);
const hpBeforeHit = snap.pipelineHp;
await debug.setPlayer(snap.pipelineX, snap.pipelineZ);
await debug.setHotfix(100);
await debug.hotfix();
await page.waitForTimeout(200);
snap = await debug.incident();
assert(snap.phase === "active" || snap.phase === "completed", `hotfix should be able to hit the pipeline node, got ${JSON.stringify(snap)}`);
if (snap.phase === "active") {
  assert(snap.pipelineHp < hpBeforeHit, `hotfix should damage the pipeline node, before=${hpBeforeHit} after=${snap.pipelineHp}`);
}

// «Деплой на паузе»: 3 spaced artifacts, magnet ignored, collect rewards
await debug.jump(3);
await debug.vent(0, 0, 3);
await debug.trigger("deploy");
await debug.clearEnemies();
snap = await debug.incident();
assert(snap.phase === "active" && snap.type === "deploy", `deploy trigger failed: ${JSON.stringify(snap)}`);
assert(snap.timer > 17 && snap.timer <= 18, `deploy timer should start at 18s, got ${snap.timer}`);
assert(Array.isArray(snap.artifacts) && snap.artifacts.length === 3, `deploy should place 3 artifacts, got ${JSON.stringify(snap.artifacts)}`);
assert((snap.artifactsCollected ?? 0) === 0, "deploy should start with 0 collected");
for (const art of snap.artifacts) {
  const radius = Math.hypot(art.x, art.z);
  assert(radius <= 18.0001, `artifact radius ${radius} exceeds 18`);
  const ventGap = Math.hypot(art.x - 0, art.z - 0);
  assert(ventGap >= 3 + 1.2, `artifact (${art.x.toFixed(2)}, ${art.z.toFixed(2)}) sits on an active vent`);
}
for (let i = 0; i < snap.artifacts.length; i++) {
  for (let j = i + 1; j < snap.artifacts.length; j++) {
    const gap = Math.hypot(snap.artifacts[i].x - snap.artifacts[j].x, snap.artifacts[i].z - snap.artifacts[j].z);
    assert(gap >= 7.5, `artifacts ${i} and ${j} are too close, gap=${gap.toFixed(2)}`);
  }
}
await debug.setMagnet(3);
await debug.setPlayer(0, 20);
const frozen = snap.artifacts.map((a) => ({ x: a.x, z: a.z }));
await page.waitForTimeout(700);
snap = await debug.incident();
for (let i = 0; i < 3; i++) {
  const moved = Math.hypot(snap.artifacts[i].x - frozen[i].x, snap.artifacts[i].z - frozen[i].z);
  assert(moved < 0.05, `magnet must not pull deploy artifacts, artifact ${i} moved ${moved.toFixed(3)}`);
}
await debug.setPlayer(snap.artifacts[0].x, snap.artifacts[0].z + 6.2);
await captureShot("incident_deploy_artifacts.png");
await debug.setPlayer(0, 20);

await page.evaluate(() => {
  if (window.__incidentKeepAlive) clearInterval(window.__incidentKeepAlive);
  window.__fridayGame.invuln = 30;
});
await debug.setHp(40, 100);
await debug.setHotfix(70);
const deployBefore = await debug.incident();
const pickupsBeforeDeploy = deployBefore.pickupCount ?? 0;
const scoreBeforeDeploy = deployBefore.score ?? 0;
for (const art of frozen) {
  await debug.setPlayer(art.x, art.z);
  await page.waitForTimeout(180);
}
await waitUntil(async () => (await debug.incident()).phase === "completed", 8000, "collect all deploy artifacts");
snap = await debug.incident();
assert((snap.artifactsCollected ?? 0) === 3, `deploy success should collect 3/3, got ${snap.artifactsCollected}`);
assert(Math.abs(snap.hp - 65) < 0.6, `deploy should heal +25 HP, got ${snap.hp}`);
assert(snap.hotfix >= 99.9, `deploy +40% hotfix from 70 should cap at 100, got ${snap.hotfix}`);
assert((snap.pickupCount ?? 0) > pickupsBeforeDeploy || (snap.score ?? 0) > scoreBeforeDeploy, "deploy success should award token shards");
assert(meshCount(snap) === 0, "collected deploy artifacts should be cleaned up");

await debug.jump(2);
await debug.trigger("deploy");
await page.evaluate(() => { window.__fridayGame.invuln = 30; });
await debug.setHp(90, 100);
await debug.setHotfix(20);
snap = await debug.incident();
for (const art of snap.artifacts) {
  await debug.setPlayer(art.x, art.z);
  await page.waitForTimeout(160);
}
await waitUntil(async () => (await debug.incident()).phase === "completed", 8000, "deploy heal cap");
snap = await debug.incident();
assert(snap.hp <= snap.maxHp + 0.01, `deploy heal must cap at max HP, hp=${snap.hp} max=${snap.maxHp}`);
assert(Math.abs(snap.hp - snap.maxHp) < 0.6, `90+25 should cap at max HP 100, got ${snap.hp}`);
assert(snap.hotfix >= 60 && snap.hotfix <= 100, `deploy should add 40% hotfix from 20, got ${snap.hotfix}`);

// Wave-end with an unsolved playable incident still penalizes without ending the run
await debug.jump(2);
await debug.setPlayer(-18, -18);
await debug.trigger("pipeline");
await parkAwayFromIncident();
await debug.clearWave();
snap = await debug.incident();
assert(snap.state !== "gameover", "failing an incident at wave end must not end the run");
assert(snap.phase === "failed" && snap.pendingElitePenalty === true, `unsolved pipeline at wave end should penalize, got ${JSON.stringify(snap)}`);

// Cleanup: restart, title, death, victory, debug jump, wave change
await debug.jump(2);
await debug.setPlayer(-18, -18);
await debug.trigger("pipeline");
await parkAwayFromIncident();
snap = await debug.incident();
assert(meshCount(snap) > 0, "pipeline trigger should create meshes before cleanup checks");
await debug.failIncident();
snap = await debug.incident();
assert(snap.pendingElitePenalty === true && snap.phase === "failed", "setup penalty before cleanup checks");

await debug.start();
await debug.lockFire(true);
snap = await debug.incident();
assert(snap.wave === 1 && snap.phase === "idle" && snap.pendingElitePenalty === false && snap.bonusUpgradeQueued === false, `restart should reset incident state, got ${JSON.stringify(snap)}`);
assert(meshCount(snap) === 0, "restart should remove incident meshes");

await debug.jump(2);
await debug.trigger("service");
await debug.complete();
await debug.clearWave();
await debug.pick(0);
snap = await debug.incident();
assert(snap.bonusUpgradePick === true, "bonus pick should be active before title cleanup");
await debug.title();
snap = await debug.incident();
assert(snap.phase === "idle" && snap.bonusUpgradeQueued === false && snap.bonusUpgradePick === false && snap.pendingElitePenalty === false, `backToTitle should reset incident state, got ${JSON.stringify(snap)}`);
assert(meshCount(snap) === 0, "backToTitle should remove incident meshes");

await debug.jump(2);
await debug.trigger("deploy");
await debug.failIncident();
await debug.gameOver();
snap = await debug.incident();
assert(snap.phase === "idle" && snap.pendingElitePenalty === false, `death should reset incident state, got ${JSON.stringify(snap)}`);
assert(meshCount(snap) === 0, "death should remove incident meshes");

await debug.jump(2);
await debug.setPlayer(-18, -18);
await debug.trigger("pipeline");
await parkAwayFromIncident();
snap = await debug.incident();
assert(meshCount(snap) > 0, "pipeline meshes should exist before victory cleanup");
await debug.failIncident();
await debug.victory();
snap = await debug.incident();
assert(snap.phase === "idle" && snap.pendingElitePenalty === false, `victory should reset incident state, got ${JSON.stringify(snap)}`);
assert(meshCount(snap) === 0, "victory should remove incident meshes");

await debug.jump(2);
await debug.trigger("service");
await debug.complete();
await debug.jump(4);
snap = await debug.incident();
assert(snap.wave === 4 && snap.phase === "scheduled", `debugJumpToWave should reschedule cleanly, got ${JSON.stringify(snap)}`);
assert(snap.bonusUpgradeQueued === false && snap.pendingElitePenalty === false && snap.championCount === 0, `debugJumpToWave should drop leftover bonus/penalty, got ${JSON.stringify(snap)}`);
assert(meshCount(snap) === 0, "debugJumpToWave should remove leftover incident meshes");

await debug.jump(2);
await debug.trigger("deploy");
snap = await debug.incident();
assert(meshCount(snap) > 0, "deploy meshes should exist before wave-change cleanup");
await debug.clearWave();
await debug.pick(0);
snap = await debug.incident();
assert(snap.wave === 3, `expected wave 3 after deploy leftover clear, got ${snap.wave}`);
assert(meshCount(snap) === 0, "wave change should not carry incident meshes forward");

// --- #30 HUD banner, direction indicator, banners, and SFX ---
await page.evaluate(() => {
  if (window.__incidentKeepAlive) clearInterval(window.__incidentKeepAlive);
  window.__incidentKeepAlive = setInterval(() => {
    const g = window.__fridayGame;
    if (!g) return;
    g.maxHp = 9999;
    g.hp = 9999;
    g.invuln = 8;
    g.hitStop = 0;
  }, 150);
});
await debug.lockFire(true);

async function hudBanner() {
  return page.evaluate(() => {
    const el = document.querySelector("[data-incident-hud='true']");
    if (!el) return null;
    return {
      title: el.querySelector("[data-incident-title='true']")?.textContent ?? "",
      progress: el.querySelector("[data-incident-progress='true']")?.textContent ?? "",
      reward: el.querySelector("[data-incident-reward='true']")?.textContent ?? "",
      ratio: Number(el.querySelector("[data-incident-timer='true']")?.getAttribute("data-ratio") ?? "NaN"),
      type: el.getAttribute("data-incident-type"),
    };
  });
}

async function waitForHud(label = "incident HUD banner") {
  await waitUntil(async () => (await hudBanner()) !== null, 2500, label);
}

async function assertHudHidden(label) {
  await page.waitForTimeout(180);
  const banner = await hudBanner();
  snap = await debug.incident();
  assert(!banner, `${label}: HUD banner should be hidden, got ${JSON.stringify(banner)}`);
  assert(snap.hud == null, `${label}: snapshot incident should be null, got ${JSON.stringify(snap.hud)}`);
  assert(snap.indicatorVisible === false, `${label}: direction indicator should be hidden`);
}

async function waitForBannerTitle(title, timeoutMs = 5500) {
  await waitUntil(async () => {
    const current = await debug.incident();
    if (current.bannerTitle === title) return true;
    const text = await page.locator(".wave-banner-title").textContent().catch(() => "");
    return text === title;
  }, timeoutMs, `banner «${title}»`);
}

async function settleCamera() {
  await page.waitForTimeout(750);
}

const REWARDS = {
  service: "бонусный апгрейд + токены",
  pipeline: "100% хотфикса + токены",
  deploy: "+25 HP, +40% хотфикса + токены",
};
const TITLES = {
  service: "Упавший сервис",
  pipeline: "Сломанный пайплайн",
  deploy: "Деплой на паузе",
};

await debug.jump(2);
await page.waitForTimeout(200);
await assertHudHidden("scheduled wave 2 before spawn");

await debug.trigger("service");
await parkAwayFromIncident();
await waitForHud();
await waitForBannerTitle(TITLES.service);
snap = await debug.incident();
let hud = await hudBanner();
assert(hud.title === TITLES.service, `service HUD title mismatch: ${hud.title}`);
assert(/^\d+\.\d \/ 3\.5 с$/.test(hud.progress), `service progress should look like "1.8 / 3.5 с", got ${hud.progress}`);
assert(hud.reward === REWARDS.service, `service reward mismatch: ${hud.reward}`);
assert(hud.ratio > 0.85 && hud.ratio <= 1, `service timer bar should start near full, ratio=${hud.ratio}`);
assert(snap.lastIncidentSfx === "incidentStart", `service start should play incidentStart, got ${snap.lastIncidentSfx}`);
assert(snap.hud?.title === TITLES.service && snap.hud?.rewardText === REWARDS.service, `snapshot HUD mismatch: ${JSON.stringify(snap.hud)}`);
await waitUntil(async () => {
  const current = await debug.incident();
  return !current.bannerTitle;
}, 5000, "start banner fade before HUD screenshot");
await captureShot("incident_hud_banner.png");

const ratioBefore = (await hudBanner()).ratio;
await page.waitForTimeout(900);
const ratioAfter = (await hudBanner()).ratio;
assert(ratioAfter < ratioBefore - 0.02, `timer bar should shrink, before=${ratioBefore} after=${ratioAfter}`);

await debug.pause();
const pausedRatio = (await hudBanner()).ratio;
const pausedHud = await hudBanner();
assert(pausedHud, "HUD banner should stay visible while paused so the frozen timer is readable");
await page.waitForTimeout(1100);
const pausedRatioAfter = (await hudBanner()).ratio;
assert(Math.abs(pausedRatioAfter - pausedRatio) < 0.001, `paused timer bar moved from ${pausedRatio} to ${pausedRatioAfter}`);
await debug.pause();
await page.waitForTimeout(500);
assert((await hudBanner()).ratio < pausedRatio - 0.01, "timer bar should resume shrinking after pause");

await debug.setPlayer(snap.spawnX, snap.spawnZ);
await settleCamera();
snap = await debug.incident();
assert(snap.targetOnScreen === true, `service target should be clearly inside the viewport, got ${JSON.stringify({ x: snap.targetScreenX, y: snap.targetScreenY, on: snap.targetOnScreen })}`);
assert(snap.indicatorVisible === false, "direction indicator must hide when the service zone is well inside the viewport");

await debug.setPlayer(snap.spawnX >= 0 ? -20 : 20, snap.spawnZ >= 0 ? -20 : 20);
await settleCamera();
snap = await debug.incident();
assert(snap.indicatorVisible === true, `direction indicator should appear when the service zone is near/off screen, target=(${snap.targetScreenX?.toFixed?.(1)}, ${snap.targetScreenY?.toFixed?.(1)})`);
assert(snap.targetOnScreen === false, "parked camera should treat the service zone as near/off the screen edge");
assert(snap.indicatorY >= 140 && snap.indicatorY <= 380, `direction indicator should sit in the playfield below the HUD and above the weapon dock, y=${snap.indicatorY}`);
await captureShot("incident_direction_indicator.png");

await debug.complete();
await waitForBannerTitle("Инцидент закрыт");
snap = await debug.incident();
assert(snap.lastIncidentSfx === "incidentSuccess", `success should play incidentSuccess, got ${snap.lastIncidentSfx}`);
assert((snap.bannerSubtitle ?? "").includes("бонусный апгрейд"), `success banner should summarize the reward, got ${snap.bannerSubtitle}`);
await assertHudHidden("service success");

await debug.jump(2);
await debug.trigger("pipeline");
await parkAwayFromIncident();
await waitForHud();
await waitForBannerTitle(TITLES.pipeline);
hud = await hudBanner();
snap = await debug.incident();
assert(hud.title === TITLES.pipeline, `pipeline HUD title mismatch: ${hud.title}`);
assert(/^\d+ \/ \d+ HP$/.test(hud.progress), `pipeline progress should look like "120 / 240 HP", got ${hud.progress}`);
assert(hud.reward === REWARDS.pipeline, `pipeline reward mismatch: ${hud.reward}`);
assert(snap.lastIncidentSfx === "incidentStart", `pipeline start should play incidentStart, got ${snap.lastIncidentSfx}`);
await debug.failIncident();
await waitForBannerTitle("Инцидент ушёл в прод");
snap = await debug.incident();
assert(snap.lastIncidentSfx === "incidentFail", `failure should play incidentFail, got ${snap.lastIncidentSfx}`);
await assertHudHidden("pipeline failure");

await debug.jump(3);
await debug.trigger("deploy");
await debug.setPlayer(-20, -20);
await waitForHud();
hud = await hudBanner();
snap = await debug.incident();
assert(hud.title === TITLES.deploy, `deploy HUD title mismatch: ${hud.title}`);
assert(hud.progress === "0 / 3", `deploy progress should start at "0 / 3", got ${hud.progress}`);
assert(hud.reward === REWARDS.deploy, `deploy reward mismatch: ${hud.reward}`);
await debug.setPlayer(-20, -20);
await settleCamera();
snap = await debug.incident();
assert(snap.indicatorVisible === true, "deploy indicator should point toward the nearest uncollected artifact when it is off-screen");
const firstArt = snap.artifacts.find((art) => !art.collected);
await debug.setPlayer(firstArt.x, firstArt.z);
await page.waitForTimeout(220);
await waitUntil(async () => ((await debug.incident()).artifactsCollected ?? 0) >= 1, 3000, "collect one deploy artifact");
hud = await hudBanner();
assert(hud.progress === "1 / 3", `deploy progress should become "1 / 3", got ${hud.progress}`);
await debug.complete();
await waitForBannerTitle("Инцидент закрыт");
await assertHudHidden("deploy success");

await debug.jump(2);
await debug.trigger("service");
await parkAwayFromIncident();
await waitForHud();
await debug.clearWave();
await assertHudHidden("wave change");

await debug.jump(2);
await debug.trigger("pipeline");
await parkAwayFromIncident();
await waitForHud();
await debug.start();
await debug.lockFire(true);
await assertHudHidden("restart");

await debug.jump(2);
await debug.trigger("deploy");
await debug.setPlayer(-20, -20);
await waitForHud();
await debug.gameOver();
await assertHudHidden("death");

await debug.jump(2);
await debug.trigger("service");
await parkAwayFromIncident();
await waitForHud();
await debug.title();
await assertHudHidden("menu exit");

await debug.jump(4);
await debug.trigger("pipeline");
await parkAwayFromIncident();
await waitForHud();
await debug.clearWave();
await debug.pick(0);
await assertHudHidden("upgrade screen / next wave");

if (consoleErrors.length) fail(`console error(s): ${consoleErrors[0]}`);

await browser.close();
server.close();
console.log("VERIFY INCIDENTS OK: mechanics, HUD banner, direction indicator, banners, SFX, and cleanup passed");
