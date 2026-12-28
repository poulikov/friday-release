/**
 * Runtime check for the incident framework (#28):
 * scheduler, trigger, spawn safety, bonus upgrade, elite penalty, cleanup, pause freeze.
 *
 * Usage: npm run build && node scripts/verify-incidents.mjs
 */
import { chromium } from "playwright";
import { createServer } from "node:http";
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

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".wasm": "application/wasm" };
const server = createServer(async (req, res) => {
  try {
    const raw = req.url === "/" ? "/index.html" : req.url.split("?")[0];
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
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const consoleErrors = [];
page.on("pageerror", (e) => consoleErrors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });

await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle" });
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

const debug = {
  incident: () => page.evaluate(() => window.__gameDebug.incident()),
  jump: (n) => page.evaluate((wave) => window.__gameDebug.jumpToWave(wave), n),
  start: () => page.evaluate(() => window.__gameDebug.startRun()),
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

// Wave 1: no incident scheduled
await debug.start();
await page.waitForTimeout(200);
let snap = await debug.incident();
assert(snap.wave === 1, `expected wave 1, got ${snap.wave}`);
assert(snap.phase === "idle" && snap.type === null, `wave 1 should not schedule an incident, got ${JSON.stringify(snap)}`);

// Wave 2: exactly one incident scheduled
await debug.jump(2);
snap = await debug.incident();
assert(snap.wave === 2, `expected wave 2, got ${snap.wave}`);
assert(snap.phase === "scheduled", `wave 2 should schedule an incident, got ${snap.phase}`);
assert(["service", "pipeline", "deploy"].includes(snap.type), `unexpected incident type ${snap.type}`);
assert(snap.delay >= 6 && snap.delay <= 8, `delay should be 6–8s, got ${snap.delay}`);
assert(snap.autoEnabled === false, "normal runs must keep auto incidents disabled until mechanics land");

// Boss waves skip incidents, including endless multiples of 5
for (const wave of [5, 10, 15]) {
  await debug.jump(wave);
  snap = await debug.incident();
  assert(snap.wave === wave, `expected wave ${wave}, got ${snap.wave}`);
  assert(snap.phase === "idle" && snap.type === null, `boss wave ${wave} should skip incidents, got ${JSON.stringify(snap)}`);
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

// Failure adds exactly one golden elite on wave 3
await debug.jump(2);
await debug.trigger("pipeline");
await debug.failIncident();
snap = await debug.incident();
assert(snap.phase === "failed" && snap.pendingElitePenalty === true, `fail should queue elite penalty, got ${JSON.stringify(snap)}`);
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

// Timer expiration fails without ending the run
await debug.jump(2);
await debug.trigger("service");
snap = await debug.incident();
assert(snap.phase === "active" && snap.state === "playing", "timer-fail setup should keep the run playing");
await waitUntil(async () => (await debug.incident()).phase === "failed", 70000, "incident timer expiration");
snap = await debug.incident();
assert(snap.state === "playing", "incident timeout must not end the run");
assert(snap.pendingElitePenalty === true, "incident timeout should queue the elite penalty");

// Normal run: auto incidents stay off, waiting past the delay does not spawn or penalize
await debug.jump(2);
snap = await debug.incident();
assert(snap.autoEnabled === false && snap.phase === "scheduled", "normal wave 2 should schedule without auto-trigger");
await waitUntil(async () => (await debug.incident()).waveElapsed >= 8.5, 60000, "normal-run delay window");
snap = await debug.incident();
assert(snap.phase === "scheduled", `normal run must not auto-activate an unsolvable incident, got ${snap.phase}`);
await debug.clearWave();
snap = await page.evaluate(() => {
  window.__gameDebug.pickUpgrade(0);
  return window.__gameDebug.incident();
});
assert(snap.wave === 3 && snap.pendingElitePenalty === false && snap.championCount === 0, `normal run must not punish an unsolvable incident, got ${JSON.stringify(snap)}`);

// Cleanup: restart, title, death, victory, debug jump
await debug.jump(2);
await debug.trigger("pipeline");
await debug.failIncident();
snap = await debug.incident();
assert(snap.pendingElitePenalty === true && snap.phase === "failed", "setup penalty before cleanup checks");

await debug.start();
snap = await debug.incident();
assert(snap.wave === 1 && snap.phase === "idle" && snap.pendingElitePenalty === false && snap.bonusUpgradeQueued === false, `restart should reset incident state, got ${JSON.stringify(snap)}`);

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

await debug.jump(2);
await debug.trigger("deploy");
await debug.failIncident();
await debug.gameOver();
snap = await debug.incident();
assert(snap.phase === "idle" && snap.pendingElitePenalty === false, `death should reset incident state, got ${JSON.stringify(snap)}`);

await debug.jump(2);
await debug.trigger("pipeline");
await debug.failIncident();
await debug.victory();
snap = await debug.incident();
assert(snap.phase === "idle" && snap.pendingElitePenalty === false, `victory should reset incident state, got ${JSON.stringify(snap)}`);

await debug.jump(2);
await debug.trigger("service");
await debug.complete();
await debug.jump(4);
snap = await debug.incident();
assert(snap.wave === 4 && snap.phase === "scheduled", `debugJumpToWave should reschedule cleanly, got ${JSON.stringify(snap)}`);
assert(snap.bonusUpgradeQueued === false && snap.pendingElitePenalty === false && snap.championCount === 0, `debugJumpToWave should drop leftover bonus/penalty, got ${JSON.stringify(snap)}`);

if (consoleErrors.length) fail(`console error(s): ${consoleErrors[0]}`);

await browser.close();
server.close();
console.log("VERIFY INCIDENTS OK: scheduler, trigger, spawn, bonus, penalty, pause, and cleanup passed");
