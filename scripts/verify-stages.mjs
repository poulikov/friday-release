/**
 * Runtime check for «Пайплайн сред» (#52 themes + #53 arena rules/gates + #54 HUD):
 * stage/wave mapping, arena rules, gate order and effects, UI, pause freeze,
 * restart/menu reset, and 390×844 layout.
 *
 * Usage: npm run build && node scripts/verify-stages.mjs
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
  console.error("VERIFY STAGES FAIL: no build output, run `npm run build` first");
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
  console.error("VERIFY STAGES FAIL:", msg);
  server.close();
  process.exit(1);
};

const assert = (cond, msg) => { if (!cond) fail(msg); };

const STAGE_BY_WAVE = {
  1: { id: "dev", name: "Dev / Local", hud: "1/4 · Dev / Local", rule: "Просторная пустая арена", range: "волны 1–5" },
  5: { id: "dev", name: "Dev / Local", hud: "1/4 · Dev / Local", rule: "Просторная пустая арена", range: "волны 1–5" },
  6: { id: "staging", name: "Staging / QA", hud: "2/4 · Staging / QA", rule: "Стойки-укрытия и сканер автотестов", range: "волны 6–10" },
  10: { id: "staging", name: "Staging / QA", hud: "2/4 · Staging / QA", rule: "Стойки-укрытия и сканер автотестов", range: "волны 6–10" },
  11: { id: "preprod", name: "Pre-Prod / Canary", hud: "3/4 · Pre-Prod / Canary", rule: "Конвейеры и отключаемые секторы", range: "волны 11–15" },
  15: { id: "preprod", name: "Pre-Prod / Canary", hud: "3/4 · Pre-Prod / Canary", rule: "Конвейеры и отключаемые секторы", range: "волны 11–15" },
  16: { id: "prod", name: "Production, 18:00", hud: "4/4 · Production, 18:00", rule: "Аварийная арена Production", range: "волны 16–20" },
  20: { id: "prod", name: "Production, 18:00", hud: "4/4 · Production, 18:00", rule: "Аварийная арена Production", range: "волны 16–20" },
  21: { id: "dev", name: "Dev / Local", hud: "1/4 · Dev / Local", rule: "Просторная пустая арена", range: "волны 1–5" },
};
const GATE_HINT = "Забеги в один из шлюзов";
const K_NULL = 0;
const TANK_HP = 8000;
const PLAYER_RADIUS = 0.85;
const SCANNER_DAMAGE = 14;
const SECTOR_DAMAGE = 8;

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
  window.__stageKeepAlive = true;
  window.__stageKeepAliveTimer = setInterval(() => {
    const g = window.__fridayGame;
    if (!g || !window.__stageKeepAlive) return;
    g.hitStop = 0;
    if (g.hp < 18) g.hp = g.maxHp;
  }, 150);
});

let fireLocked = true;
const debug = {
  stage: () => page.evaluate(() => window.__gameDebug.stage()),
  gate: () => page.evaluate(() => window.__gameDebug.gate()),
  deals: () => page.evaluate(() => window.__gameDebug.deals()),
  combat: () => page.evaluate(() => window.__gameDebug.combat()),
  hud: () => page.evaluate(() => window.__fridayGame.snapshot()),
  covers: () => page.evaluate(() => window.__gameDebug.coverPositions()),
  start: async () => {
    await page.evaluate(() => { window.__stageKeepAlive = true; });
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
  setHp: (hp, maxHp) => page.evaluate(([h, m]) => window.__gameDebug.setHp(h, m), [hp, maxHp]),
  setPlayer: (x, z) => page.evaluate(([px, pz]) => window.__gameDebug.setPlayerPos(px, pz), [x, z]),
  setWallet: (n) => page.evaluate((count) => window.__gameDebug.setTokenWallet(count), n),
  lockFire: async (locked) => {
    fireLocked = locked;
    await page.evaluate((on) => window.__gameDebug.lockFire(on), locked);
  },
  spawn: (kind, x, z) => page.evaluate(([k, sx, sz]) => window.__gameDebug.spawnEnemyAt(k, sx, sz), [kind, x, z]),
  setEnemyHp: (index, hp) => page.evaluate(([i, n]) => window.__gameDebug.setEnemyHp(i, n), [index, hp]),
  setEnemyPos: (index, x, z) => page.evaluate(([i, x, z]) => window.__gameDebug.setEnemyPos(i, x, z), [index, x, z]),
  stun: (duration = 30) => page.evaluate((d) => window.__gameDebug.stunEnemies(d), duration),
  tryDash: () => page.evaluate(() => window.__gameDebug.tryDash()),
  startScanner: () => page.evaluate(() => window.__gameDebug.startScanner()),
  startSector: (index) => page.evaluate((i) => window.__gameDebug.startSector(i), index),
  startConveyor: () => page.evaluate(() => window.__gameDebug.startConveyor()),
  openGates: () => page.evaluate(() => window.__gameDebug.openGatePhase()),
  enterGate: (id) => page.evaluate((gate) => window.__gameDebug.enterGate(gate), id),
  continueEndless: () => page.evaluate(() => window.__gameDebug.continueEndless()),
  openDeal: (id) => page.evaluate((deal) => window.__gameDebug.openDealUpgrade(deal), id),
  triggerIncident: (type) => page.evaluate((t) => window.__gameDebug.triggerIncident(t), type),
  completeIncident: () => page.evaluate(() => window.__gameDebug.completeIncident()),
  reroll: () => page.evaluate(() => window.__gameDebug.rerollUpgrades()),
  blocksBullet: (x, z) => page.evaluate(([px, pz]) => window.__gameDebug.pointBlocksEnemyBullet(px, pz), [x, z]),
};

async function waitUntil(predicate, timeoutMs, label) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const result = await predicate();
    if (result) return result;
    await page.waitForTimeout(40);
  }
  const stage = await debug.stage().catch(() => null);
  const gate = await debug.gate().catch(() => null);
  const combat = await debug.combat().catch(() => null);
  fail(`timeout waiting for ${label}; stage=${JSON.stringify(stage)} gate=${JSON.stringify(gate)} combat=${JSON.stringify(combat)}`);
}

async function captureShot(name) {
  const dir = await resolveShotDir();
  await page.waitForTimeout(180);
  await page.screenshot({ path: join(dir, name), type: "png" });
}

async function waitForTheme(stageId) {
  await waitUntil(async () => {
    const snap = await debug.stage();
    return snap && snap.id === stageId && snap.appliedThemeId === stageId && snap.transitionActive === false;
  }, 2500, `theme ${stageId}`);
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

async function waitForUpgrade() {
  await waitUntil(async () => (await debug.deals()).state === "upgrade", 2500, "upgrade screen");
}

async function waitForGatePhase() {
  await waitUntil(async () => (await debug.gate()).gatePhase === true, 2500, "gate phase");
}

async function waitForPlaying() {
  await waitUntil(async () => (await debug.deals()).state === "playing", 2500, "playing state");
}

async function openGatesAfterWave(wave) {
  await debug.jump(wave);
  await debug.clearWave();
  await waitForUpgrade();
  const hud = await debug.hud();
  assert(hud.nextWaveOpensGates === true, `upgrade after wave ${wave} should forecast gates, nextWaveOpensGates=${hud.nextWaveOpensGates}`);
  await pickRegular();
  await waitForGatePhase();
  const gate = await debug.gate();
  assert(gate.wave === wave, `gate phase should stay on wave ${wave}, got ${gate.wave}`);
  assert(gate.gates.length === 2, `expected 2 gates after wave ${wave}, got ${gate.gates.length}`);
  assert(gate.state === "playing", `gate phase should stay in playing, got ${gate.state}`);
  return gate;
}

function envKinds(hud) {
  return (hud.environmentObjects ?? []).map((obj) => obj.kind);
}

function coverHits(cover, x, z, radius = 0) {
  const dx = x - cover.x;
  const dz = z - cover.z;
  const c = Math.cos(cover.yaw);
  const s = Math.sin(cover.yaw);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  return Math.abs(lx) <= cover.halfW + radius && Math.abs(lz) <= cover.halfD + radius;
}

async function holdToward(dx, dz, ms) {
  const keys = [];
  if (dx > 0.25) keys.push("KeyD");
  if (dx < -0.25) keys.push("KeyA");
  if (dz > 0.25) keys.push("KeyS");
  if (dz < -0.25) keys.push("KeyW");
  for (const key of keys) await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  for (const key of keys) await page.keyboard.up(key);
}

async function readRuntime() {
  return page.evaluate(() => {
    const g = window.__fridayGame;
    return {
      hp: g.hp,
      maxHp: g.maxHp,
      invuln: g.invuln,
      px: g.px,
      pz: g.pz,
      dashTimer: g.dashTimer,
      scannerPhase: g.scannerPhase,
      scannerTimer: g.scannerTimer,
      scannerBeam: g.scannerBeam,
      sectorPhase: g.sectorPhase,
      sectorTimer: g.sectorTimer,
      sectorIndex: g.sectorIndex,
      conveyorTimers: g.conveyorTimers.slice(),
      conveyorLanes: g.conveyorLanes.map((lane) => ({ ...lane })),
      gateTimer: g.gateTimer,
      rackCount: g.rackCoverMesh.count,
      columnCount: g.columnCoverMesh.count,
      scannerVisible: !!(g.scannerWarnMesh.visible || g.scannerBeamMesh.visible),
      sectorVisible: g.sectorMeshes.some((mesh) => mesh.visible),
      conveyorVisible: g.conveyorMeshes.some((mesh) => mesh.visible),
    };
  });
}

async function setInvuln(value) {
  await page.evaluate((v) => { window.__fridayGame.invuln = v; }, value);
}

async function enableDamageMode() {
  await page.evaluate(() => { window.__stageKeepAlive = false; });
  await setInvuln(0);
}

async function disableDamageMode() {
  await page.evaluate(() => { window.__stageKeepAlive = true; });
  await setInvuln(8);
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
      stage: box("[data-hud-stage='true']"),
      wave: box(".hud-wave"),
      tokens: box("[data-hud-tokens='true']"),
      vitals: box(".hud-vitals"),
      score: box(".hud-score-block"),
      hint: box("[data-hud-hint='true']"),
      pause: box("[data-pause-stage='true']"),
      forecast: box(".threat-forecast"),
      forecastGates: box("[data-forecast-gates='true']"),
    };
  });
}

async function overlayInk() {
  return page.evaluate(() => {
    const canvas = document.getElementById("fx-canvas");
    if (!(canvas instanceof HTMLCanvasElement)) return { ok: false, reason: "no overlay canvas" };
    const ctx = canvas.getContext("2d");
    if (!ctx) return { ok: false, reason: "no 2d context" };
    const { width, height } = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    let opaque = 0;
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        const a = data[(y * width + x) * 4 + 3];
        if (a < 24) continue;
        opaque++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
    return { ok: true, opaque, minX, minY, maxX, maxY, width, height };
  });
}

async function spawnTank(x, z) {
  await debug.spawn(K_NULL, x, z);
  await debug.setEnemyHp(0, TANK_HP);
  await debug.setEnemyPos(0, x, z);
  await debug.stun(30);
}

async function spawnRegularEnemy(x, z) {
  for (let attempt = 0; attempt < 12; attempt++) {
    await page.evaluate(() => window.__gameDebug.clearEnemies());
    const spawned = await debug.spawn(K_NULL, x, z);
    const combat = await debug.combat();
    const enemy = combat.enemies[0];
    // debugSpawnEnemyAt clears the champion flag but leaves elite HP, so reject elite-sized HP.
    if (spawned && enemy && enemy.hp < 80) return enemy;
  }
  fail("could not spawn a non-elite enemy for HP comparison");
}

// --- Wave/stage mapping, themes, empty Dev arena ---
await debug.start();
for (const wave of [1, 5, 6, 10, 11, 15, 16, 20, 21]) {
  await debug.jump(wave);
  const expected = STAGE_BY_WAVE[wave];
  await waitForTheme(expected.id);
  const stage = await debug.stage();
  const hud = await debug.hud();
  assert(stage.id === expected.id, `wave ${wave} should be stage ${expected.id}, got ${stage.id}`);
  assert(stage.name === expected.name, `wave ${wave} stage name mismatch: ${stage.name}`);
  assert(stage.appliedThemeId === expected.id, `wave ${wave} theme should be ${expected.id}, got ${stage.appliedThemeId}`);
  assert(hud.stageHudLabel === expected.hud, `wave ${wave} HUD label should be ${expected.hud}, got ${hud.stageHudLabel}`);
  assert(hud.stageRule === expected.rule, `wave ${wave} rule mismatch: ${hud.stageRule}`);
  assert(hud.stageWaveRange === expected.range, `wave ${wave} range should be ${expected.range}, got ${hud.stageWaveRange}`);
  const label = await page.locator("[data-hud-stage-label='true']").textContent();
  assert(label === expected.hud, `DOM HUD stage label mismatch on wave ${wave}: ${label}`);
}

await debug.jump(1);
await waitForTheme("dev");
let hud = await debug.hud();
let runtime = await readRuntime();
assert(hud.victoryWave === 20, `campaign HUD should use victory wave 20, got ${hud.victoryWave}`);
assert(((await page.locator(".hud-wave strong").textContent()) ?? "").includes("ВОЛНА 1/20"), "HUD should show ВОЛНА 1/20");
assert((await debug.covers()).length === 0, "Dev arena should have no cover obstacles");
assert(envKinds(hud).length === 0, `Dev arena should have no environment objects, got ${JSON.stringify(hud.environmentObjects)}`);
assert(runtime.rackCount === 0 && runtime.columnCount === 0, "Dev should hide rack and column meshes");
assert(!runtime.scannerVisible && !runtime.sectorVisible && !runtime.conveyorVisible, "Dev should hide scanner, sectors, and conveyors");
await debug.setPlayer(-8, 0);
await holdToward(1, 0, 700);
runtime = await readRuntime();
assert(runtime.px > -4, `Dev player should walk freely across the empty arena, px=${runtime.px}`);

// --- Staging covers, bullets, scanner ---
await debug.jump(6);
await waitForTheme("staging");
hud = await debug.hud();
let covers = await debug.covers();
runtime = await readRuntime();
assert(covers.length === 4, `Staging should place 4 racks, got ${covers.length}`);
assert(envKinds(hud).filter((kind) => kind === "rack").length === 4, `Staging HUD should list 4 racks, got ${JSON.stringify(hud.environmentObjects)}`);
assert(runtime.rackCount === 4 && runtime.columnCount === 0, `Staging meshes should show 4 racks, racks=${runtime.rackCount} columns=${runtime.columnCount}`);
assert(await debug.blocksBullet(covers[0].x, covers[0].z), "Staging rack center should block enemy bullets");

const rack = covers[0];
const rackLen = Math.hypot(rack.x, rack.z) || 1;
const inwardX = rack.x - (rack.x / rackLen) * 4.6;
const inwardZ = rack.z - (rack.z / rackLen) * 4.6;
await debug.setPlayer(inwardX, inwardZ);
await holdToward(rack.x / rackLen, rack.z / rackLen, 1100);
runtime = await readRuntime();
assert(!coverHits(rack, runtime.px, runtime.pz, PLAYER_RADIUS - 0.05), `player should not pass through a Staging rack, pos=${runtime.px.toFixed(2)},${runtime.pz.toFixed(2)}`);
assert(Math.hypot(runtime.px - rack.x, runtime.pz - rack.z) > 1.1, "player should be pushed out of the Staging rack");

await debug.jump(6);
await enableDamageMode();
await debug.setHp(100, 100);
const outerX = rack.x + (rack.x / rackLen) * 4.2;
const outerZ = rack.z + (rack.z / rackLen) * 4.2;
await debug.setPlayer(inwardX, inwardZ);
await page.evaluate(([x, z, vx, vz]) => {
  window.__fridayGame.spawnEnemyBullet(x, z, vx, vz, 12);
}, [outerX, outerZ, (inwardX - outerX) * 1.6, (inwardZ - outerZ) * 1.6]);
await waitUntil(async () => (await debug.gate()).eBulletCount === 0, 2000, "enemy bullet extinguished by rack");
hud = await debug.hud();
assert(hud.hp === 100, `enemy bullet should not reach the player behind a rack, hp=${hud.hp}`);

await debug.jump(6);
await debug.setPlayer(inwardX, inwardZ);
await spawnTank(outerX, outerZ);
const hpBeforeShot = (await debug.combat()).enemies[0]?.hp;
assert(hpBeforeShot > 1000, `tank enemy should spawn behind the rack, hp=${hpBeforeShot}`);
await debug.lockFire(false);
await waitUntil(async () => {
  await debug.lockFire(false);
  await debug.setEnemyPos(0, outerX, outerZ);
  await debug.setPlayer(inwardX, inwardZ);
  const combat = await debug.combat();
  return combat.enemies[0] && combat.enemies[0].hp < hpBeforeShot - 1;
}, 5000, "player shot through Staging rack");
await debug.lockFire(true);

await debug.jump(6);
await enableDamageMode();
await debug.setHp(100, 100);
await debug.startScanner();
await waitUntil(async () => (await debug.gate()).scannerPhase === "warn", 1500, "scanner warning");
runtime = await readRuntime();
assert(runtime.scannerBeam, "scanner warning should create a beam");
await debug.setPlayer(runtime.scannerBeam.originX, runtime.scannerBeam.originZ);
await waitUntil(async () => (await debug.hud()).hp < 100, 2500, "scanner damage without dash");
hud = await debug.hud();
const hpAfterScanner = hud.hp;
assert(Math.abs((100 - hpAfterScanner) - SCANNER_DAMAGE) < 0.2, `scanner should deal ${SCANNER_DAMAGE} damage, hp=${hpAfterScanner}`);
await page.waitForTimeout(280);
hud = await debug.hud();
assert(hud.hp === hpAfterScanner, `scanner should hit only once per pass, hp=${hud.hp}`);

await debug.jump(6);
await enableDamageMode();
await debug.setHp(100, 100);
await debug.startScanner();
await waitUntil(async () => (await debug.gate()).scannerPhase === "warn", 1500, "scanner warning before dash");
await debug.setPlayer(16, 16);
await waitUntil(async () => (await debug.gate()).scannerPhase === "active", 2000, "scanner active for dash");
const dashResult = await page.evaluate(async () => {
  const g = window.__fridayGame;
  if (g.scannerPhase !== "active" || !g.scannerBeam) {
    return { ok: false, reason: "scanner was not active at dash", hp: g.hp, phase: g.scannerPhase };
  }
  g.invuln = 0;
  window.__gameDebug.setPlayerPos(g.scannerBeam.originX, g.scannerBeam.originZ);
  window.__gameDebug.tryDash();
  if (g.dashTimer <= 0) {
    return { ok: false, reason: "dash did not start", hp: g.hp, dashTimer: g.dashTimer, phase: g.scannerPhase };
  }
  const dashStart = Date.now();
  while (g.dashTimer > 0 && Date.now() - dashStart < 400) {
    if (g.scannerBeam) window.__gameDebug.setPlayerPos(g.scannerBeam.originX, g.scannerBeam.originZ);
    if (g.hp < 99.5) {
      return { ok: false, reason: "damaged during dash", hp: g.hp, dashTimer: g.dashTimer, phase: g.scannerPhase };
    }
    await new Promise((resolve) => setTimeout(resolve, 8));
  }
  window.__gameDebug.setPlayerPos(16, 16);
  return { ok: g.hp > 99.5, reason: "hp dropped after dash", hp: g.hp, dashTimer: g.dashTimer, phase: g.scannerPhase };
});
assert(dashResult.ok, `scanner dash protection failed: ${JSON.stringify(dashResult)}`);
await waitUntil(async () => (await debug.gate()).scannerPhase === "idle", 1500, "scanner pass finished after dash");
hud = await debug.hud();
assert(hud.hp === 100, `dash through the scanner should keep HP, hp=${hud.hp}`);
await disableDamageMode();

// Stage change removes previous objects
await debug.jump(6);
await waitForTheme("staging");
assert((await debug.covers()).length === 4, "setup: staging racks before leaving the stage");
await debug.jump(11);
await waitForTheme("preprod");
hud = await debug.hud();
runtime = await readRuntime();
assert((await debug.covers()).length === 0, "leaving Staging should remove racks");
assert(runtime.rackCount === 0, "Staging rack mesh should hide on Pre-Prod");
assert(!envKinds(hud).includes("rack"), "Pre-Prod HUD must not keep Staging racks");

// --- Pre-Prod conveyors and disabled sectors ---
await debug.jump(11);
await waitForTheme("preprod");
hud = await debug.hud();
assert(envKinds(hud).filter((kind) => kind === "conveyor").length === 2, `Pre-Prod should expose 2 conveyor lanes, got ${JSON.stringify(hud.environmentObjects)}`);
assert(!envKinds(hud).includes("rack") && !envKinds(hud).includes("column"), "Pre-Prod should not keep racks or columns");
runtime = await readRuntime();
assert(runtime.conveyorVisible && runtime.sectorVisible, "Pre-Prod should show conveyor and sector meshes");
assert(!runtime.scannerVisible, "Pre-Prod should not show the scanner");

await debug.startConveyor();
await waitUntil(async () => {
  const lanes = (await debug.gate()).conveyorLanes;
  return lanes.length === 2 && lanes.every((lane) => lane.warning === false);
}, 2000, "conveyor warning finished");
let gateSnap = await debug.gate();
const xLane = gateSnap.conveyorLanes.find((lane) => lane.axis === "x");
assert(xLane, "expected an X-axis conveyor lane");
await debug.setPlayer(8, 0);
const beforePush = await readRuntime();
await page.waitForTimeout(700);
const afterPush = await readRuntime();
const dx = afterPush.px - beforePush.px;
assert(Math.abs(dx) > 1.2, `conveyor should push the player along the lane, dx=${dx}`);
assert(Math.sign(dx) === xLane.dir, `conveyor push should follow lane dir=${xLane.dir}, dx=${dx}`);

await page.evaluate(() => { window.__fridayGame.conveyorTimers[0] = 0.12; });
await waitUntil(async () => {
  const lane = (await debug.gate()).conveyorLanes.find((item) => item.axis === "x");
  return lane && lane.dir === -xLane.dir;
}, 1500, "conveyor direction flip");
gateSnap = await debug.gate();
const flipped = gateSnap.conveyorLanes.find((lane) => lane.axis === "x");
await debug.setPlayer(8, 0);
const beforeFlipPush = await readRuntime();
await page.waitForTimeout(700);
const afterFlipPush = await readRuntime();
const dxFlip = afterFlipPush.px - beforeFlipPush.px;
assert(Math.sign(dxFlip) === flipped.dir, `conveyor should reverse after the timer, dir=${flipped.dir} dx=${dxFlip}`);

await debug.jump(11);
await enableDamageMode();
await debug.setHp(100, 100);
await setInvuln(0);
await debug.setPlayer(8, 0);
await debug.startSector(0);
await waitUntil(async () => (await debug.gate()).sectorPhase === "warn", 1500, "sector warning");
await debug.setPlayer(8, 0);
await page.waitForTimeout(700);
hud = await debug.hud();
assert(hud.hp === 100, `disabled sector must not damage during warning, hp=${hud.hp}`);
await waitUntil(async () => (await debug.gate()).sectorPhase === "active", 2000, "sector active");
await debug.setPlayer(8, 0);
await waitUntil(async () => (await debug.hud()).hp < 100, 1500, "sector damage in active phase");
hud = await debug.hud();
assert(Math.abs((100 - hud.hp) - SECTOR_DAMAGE) < 0.2, `active sector should deal ${SECTOR_DAMAGE} damage, hp=${hud.hp}`);
await disableDamageMode();

await debug.jump(11);
assert(envKinds(await debug.hud()).includes("conveyor"), "setup: Pre-Prod conveyors before Production");
await debug.jump(16);
await waitForTheme("prod");
hud = await debug.hud();
runtime = await readRuntime();
assert(!envKinds(hud).includes("conveyor") && !envKinds(hud).includes("sector"), "Production must drop Pre-Prod conveyors and sectors");
assert(!runtime.conveyorVisible && !runtime.sectorVisible && !runtime.scannerVisible, "Production should hide Pre-Prod/Staging hazards");

// --- Production columns ---
covers = await debug.covers();
assert(covers.length === 4, `Production should place 4 columns, got ${covers.length}`);
assert(envKinds(hud).filter((kind) => kind === "column").length === 4, `Production HUD should list 4 columns, got ${JSON.stringify(hud.environmentObjects)}`);
assert(runtime.columnCount === 4 && runtime.rackCount === 0, `Production meshes should show 4 columns, columns=${runtime.columnCount} racks=${runtime.rackCount}`);
assert(!envKinds(hud).includes("scanner") && !envKinds(hud).includes("conveyor") && !envKinds(hud).includes("sector"), "Production arena must not include scanner, conveyors, or sectors");
const column = covers[0];
const colLen = Math.hypot(column.x, column.z) || 1;
await debug.setPlayer(column.x - (column.x / colLen) * 4.6, column.z - (column.z / colLen) * 4.6);
await holdToward(column.x / colLen, column.z / colLen, 1100);
runtime = await readRuntime();
assert(!coverHits(column, runtime.px, runtime.pz, PLAYER_RADIUS - 0.05), `player should not pass through a Production column, pos=${runtime.px.toFixed(2)},${runtime.pz.toFixed(2)}`);

await debug.jump(21);
await waitForTheme("dev");
assert((await debug.stage()).id === "dev", "endless wave 21 should start loop 2 on Dev / Local");
assert((await debug.stage()).loop === 2 && (await debug.stage()).localWave === 1, `wave 21 should be loop 2 local wave 1, got ${JSON.stringify(await debug.stage())}`);
assert((await debug.covers()).length === 0, "loop 2 Dev should have no cover obstacles");
assert(((await page.locator(".hud-wave strong").textContent()) ?? "").includes("v2.0 · ВОЛНА 21 · ∞"), "endless HUD should show the loop next to the wave");

// --- Gate opening order ---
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
await waitUntil(async () => (await debug.deals()).state === "victory", 2500, "victory after wave 20");
gateSnap = await debug.gate();
assert(gateSnap.gatePhase === false && gateSnap.gates.length === 0, "wave 20 victory must not open gates");
assert((await debug.hud()).gatePhase === false, "HUD must not report a gate phase after wave 20");
assert((await page.locator(".victory-card .modal-tag").textContent())?.includes("20/20 ВОЛН ПРОЙДЕНО"), "victory screen should report 20/20 waves");

await debug.continueEndless();
await waitForUpgrade();
await pickRegular();
await waitForGatePhase();
gateSnap = await debug.gate();
assert(gateSnap.wave === 20 && gateSnap.stageId === "prod", `continuing after victory should open gates on wave 20, got ${JSON.stringify({ wave: gateSnap.wave, stage: gateSnap.stageId })}`);
await debug.enterGate("coffeeRoom");
await waitForPlaying();
assert((await debug.stage()).id === "dev" && (await debug.stage()).wave === 21, "endless continuation should start wave 21 on Dev / Local");
assert((await debug.hud()).endless === true, "continuation after victory should enter endless mode");
assert((await debug.hud()).loop === 2, `continuation should enter loop 2, got ${(await debug.hud()).loop}`);
assert(((await page.locator(".hud-wave strong").textContent()) ?? "").includes("v2.0 · ВОЛНА 21 · ∞"), "continuation HUD should show v2.0 · ВОЛНА 21 · ∞");

await debug.start();
await debug.jump(25);
await debug.clearWave();
await waitForUpgrade();
await pickRegular();
await waitForGatePhase();
gateSnap = await debug.gate();
assert(gateSnap.wave === 25 && gateSnap.stageId === "dev", `endless wave 25 should open gates on Dev, got ${JSON.stringify({ wave: gateSnap.wave, stage: gateSnap.stageId })}`);
assert(gateSnap.gates.length === 2, "endless wave 25 should open two gates");
await debug.enterGate("coffeeRoom");
await waitForPlaying();
assert((await debug.stage()).id === "staging" && (await debug.stage()).wave === 26, "after wave 25 gates the run should continue on Staging wave 26");

await debug.jump(31);
await waitForTheme("preprod");
assert((await debug.stage()).id === "preprod" && (await debug.stage()).localWave === 11, "loop 2 wave 31 should be Pre-Prod local wave 11");
await debug.jump(36);
await waitForTheme("prod");
assert((await debug.stage()).id === "prod" && (await debug.stage()).localWave === 16, "loop 2 wave 36 should be Production local wave 16");
await debug.jump(40);
await debug.clearWave();
await waitForUpgrade();
await pickRegular();
await waitForGatePhase();
gateSnap = await debug.gate();
assert(gateSnap.wave === 40 && gateSnap.stageId === "prod", `loop 2 finale should open gates on wave 40, got ${JSON.stringify({ wave: gateSnap.wave, stage: gateSnap.stageId })}`);
await debug.enterGate("coffeeRoom");
await waitForPlaying();
assert((await debug.stage()).id === "dev" && (await debug.stage()).wave === 41, "entering the loop-2 gate should start loop 3 on Dev / Local");
assert((await debug.hud()).loop === 3, `wave 41 should be loop 3, got ${(await debug.hud()).loop}`);

await debug.start();
await debug.jump(10);
await debug.clearWave();
await waitForUpgrade();
await debug.openDeal("prodCredit");
await pickDeal("prodCredit");
await waitUntil(async () => (await debug.deals()).creditUpgradePicksRemaining === 2, 2500, "first credit pick before gates");
assert((await debug.gate()).gatePhase === false, "gates must wait until credit extra picks finish");
await pickRegular();
await waitUntil(async () => (await debug.deals()).creditUpgradePicksRemaining === 1, 2500, "second credit pick before gates");
assert((await debug.gate()).gatePhase === false, "gates must still wait after the first credit pick");
await pickRegular();
await waitForGatePhase();
assert((await debug.gate()).wave === 10, "gates should open after both credit picks on wave 10");

await debug.start();
await debug.jump(5);
await debug.triggerIncident("service");
await debug.completeIncident();
await debug.clearWave();
await waitForUpgrade();
assert((await debug.deals()).bonusUpgradeQueued === true, "service success should queue a bonus pick");
await pickRegular();
await waitUntil(async () => (await debug.deals()).bonusUpgradePick === true, 2500, "bonus upgrade before gates");
assert((await debug.gate()).gatePhase === false, "gates must wait until the service bonus pick finishes");
await pickRegular();
await waitForGatePhase();
assert((await debug.gate()).wave === 5, "gates should open after the bonus pick on wave 5");

await debug.start();
await debug.jump(10);
await debug.triggerIncident("service");
await debug.completeIncident();
await debug.clearWave();
await waitForUpgrade();
await debug.openDeal("prodCredit");
await pickDeal("prodCredit");
await waitUntil(async () => (await debug.deals()).creditUpgrade === true, 2500, "credit pick with queued bonus");
assert((await debug.deals()).bonusUpgradeQueued === true, "queued bonus must survive credit picks");
await pickRegular();
await waitUntil(async () => (await debug.deals()).creditUpgradePicksRemaining === 1, 2500, "second credit pick with bonus");
await pickRegular();
await waitUntil(async () => (await debug.deals()).bonusUpgradePick === true, 2500, "bonus pick after credit");
assert((await debug.gate()).gatePhase === false, "gates must wait for the preserved bonus pick");
await pickRegular();
await waitForGatePhase();

// --- Gate effects ---
await debug.start();
await debug.jump(6);
const baselineEnemy = await spawnRegularEnemy(6, 0);
assert(baselineEnemy?.hp > 0, "baseline enemy should spawn on wave 6");
const baselineHp = baselineEnemy.hp;

await debug.start();
await openGatesAfterWave(5);
await debug.enterGate("urgentPatch");
await waitForUpgrade();
hud = await debug.hud();
assert(hud.state === "upgrade", "urgent patch should open an extra upgrade pick");
assert((await debug.deals()).choiceCards.every((card) => card.kind === "upgrade"), "urgent patch extra pick must be a regular upgrade screen");
assert((await page.locator("[data-deal-card='true']").count()) === 0, "urgent patch extra pick must not offer a deal");
assert(hud.nextWaveOpensGates === false, "urgent patch extra pick should not forecast another gate phase");
await pickRegular();
await waitForPlaying();
assert((await debug.stage()).wave === 6 && (await debug.stage()).id === "staging", "after urgent patch the next stage wave should start");
assert((await debug.gate()).activeGateEffect === "urgentPatch", "urgent patch effect should stay active on the next stage");
await page.evaluate(() => window.__gameDebug.holdWaveSpawns());
await page.evaluate(() => window.__gameDebug.clearEnemies());
const patchedEnemy = await spawnRegularEnemy(6, 0);
assert(patchedEnemy.hp > baselineHp * 1.1, `urgent patch should raise enemy HP, baseline=${baselineHp} patched=${patchedEnemy.hp}`);
assert(Math.abs(patchedEnemy.hp / baselineHp - 1.15) < 0.03, `urgent patch HP multiplier should be 1.15, baseline=${baselineHp} patched=${patchedEnemy.hp}`);

await debug.start();
await debug.setHp(22, 100);
await openGatesAfterWave(5);
await debug.setHp(22);
await debug.enterGate("coffeeRoom");
await waitForPlaying();
hud = await debug.hud();
assert(hud.hp === hud.maxHp, `coffee room should restore HP to max, hp=${hud.hp}/${hud.maxHp}`);
assert((await debug.gate()).freeReroll === true, "coffee room should grant a free reroll");
await waitUntil(async () => (await page.locator("[data-hud-gate-effect='true']").textContent())?.includes("Бесплатный переброс"), 2000, "HUD free reroll label");
await page.evaluate(() => window.__gameDebug.holdWaveSpawns());
await debug.clearWave();
await waitForUpgrade();
await debug.setWallet(0);
hud = await debug.hud();
assert(hud.rerollAvailable === true, "free reroll should be available with 0 tokens");
const walletBeforeFree = hud.tokenWallet;
await debug.reroll();
hud = await debug.hud();
assert(hud.tokenWallet === walletBeforeFree, `free reroll must not spend tokens, wallet=${hud.tokenWallet}`);
assert(hud.freeReroll === false, "free reroll should be consumed after use");
assert(hud.rerollCost === 15, `free reroll must not raise the paid reroll cost, cost=${hud.rerollCost}`);

await debug.start();
await openGatesAfterWave(5);
gateSnap = await debug.gate();
assert(gateSnap.gateTimer > 24 && gateSnap.gateTimer <= 25, `gate timer should start at 25s, got ${gateSnap.gateTimer}`);
const leftGate = gateSnap.gates.find((g) => g.x < 0);
const rightGate = gateSnap.gates.find((g) => g.x > 0);
assert(leftGate && rightGate, "gates should stand on the left and right");
await debug.setPlayer(-8, 0);
await page.evaluate(() => { window.__fridayGame.gateTimer = 0.08; });
await waitUntil(async () => (await debug.gate()).gatePhase === false, 1500, "gate timeout");
gateSnap = await debug.gate();
assert(gateSnap.selectedGate === leftGate.id, `timeout should pick the nearest gate ${leftGate.id}, got ${gateSnap.selectedGate}`);

// --- UI: labels, HUD hint, forecast, pause ---
await debug.start();
await debug.jump(5);
await debug.clearWave();
await waitForUpgrade();
hud = await debug.hud();
assert(hud.nextWaveThreats.some((item) => item.text === STAGE_BY_WAVE[6].rule), `upgrade forecast should mention the next stage rule, got ${JSON.stringify(hud.nextWaveThreats)}`);
assert((await page.locator("[data-forecast-gates='true']").count()) === 1, "upgrade screen should forecast gates after the pick");
assert((await page.locator(".forecast-chip").allTextContents()).some((text) => text.includes(STAGE_BY_WAVE[6].rule)), "forecast chips should include the Staging rule");
await pickRegular();
await waitForGatePhase();
await waitUntil(async () => ((await page.locator("[data-hud-hint='true']").textContent()) ?? "").includes(GATE_HINT), 2000, "gate hint in HUD");
gateSnap = await debug.gate();
assert(gateSnap.gates.every((g) => g.name === "Срочный патч" || g.name === "Кофе-комната"), `gate names missing: ${JSON.stringify(gateSnap.gates)}`);
await page.waitForTimeout(220);
let ink = await overlayInk();
assert(ink.ok && ink.opaque > 40, `gate labels should be drawn on the overlay, ink=${JSON.stringify(ink)}`);
await captureShot("stage_gates_desktop.png");

await debug.pause();
await waitUntil(async () => (await debug.deals()).state === "paused", 2000, "pause during gates");
assert((await page.locator("[data-pause-stage='true']").count()) === 1, "pause should show the current stage");
const pauseText = await page.locator("[data-pause-stage='true']").textContent();
assert(pauseText.includes("Dev / Local") && pauseText.includes("Просторная пустая арена"), `pause should show stage and rule, got ${pauseText}`);
assert(pauseText.includes("Эффект шлюза"), `pause should show the gate effect row, got ${pauseText}`);
const pausedGateTimer = (await debug.gate()).gateTimer;
await page.waitForTimeout(900);
assert(Math.abs((await debug.gate()).gateTimer - pausedGateTimer) < 0.001, `paused gate timer moved from ${pausedGateTimer} to ${(await debug.gate()).gateTimer}`);
assert((await debug.gate()).gatePhase === true, "gates should remain after pausing");
await debug.pause();
await waitForPlaying();
await page.waitForTimeout(350);
assert((await debug.gate()).gateTimer < pausedGateTimer - 0.15, "gate timer should resume after pause");
await debug.enterGate("coffeeRoom");
await waitForPlaying();

await debug.jump(6);
await debug.startScanner();
await waitUntil(async () => (await debug.gate()).scannerPhase === "warn", 1500, "scanner warn before pause");
await debug.pause();
runtime = await readRuntime();
const pausedScannerTimer = runtime.scannerTimer;
const pausedScannerPhase = runtime.scannerPhase;
await page.waitForTimeout(900);
runtime = await readRuntime();
assert(runtime.scannerPhase === pausedScannerPhase, `paused scanner phase changed from ${pausedScannerPhase} to ${runtime.scannerPhase}`);
assert(Math.abs(runtime.scannerTimer - pausedScannerTimer) < 0.001, `paused scanner timer moved from ${pausedScannerTimer} to ${runtime.scannerTimer}`);
await debug.pause();
await waitForPlaying();
await page.waitForTimeout(350);
runtime = await readRuntime();
assert(runtime.scannerTimer < pausedScannerTimer - 0.12 || runtime.scannerPhase !== "warn", "scanner timer should resume after pause");

await debug.jump(11);
await debug.startSector(2);
await waitUntil(async () => (await debug.gate()).sectorPhase === "warn", 1500, "sector warn before pause");
await debug.startConveyor();
await debug.pause();
runtime = await readRuntime();
const pausedSectorTimer = runtime.sectorTimer;
const pausedConveyorTimers = runtime.conveyorTimers.slice();
await page.waitForTimeout(900);
runtime = await readRuntime();
assert(Math.abs(runtime.sectorTimer - pausedSectorTimer) < 0.001, `paused sector timer moved from ${pausedSectorTimer} to ${runtime.sectorTimer}`);
assert(runtime.conveyorTimers.every((timer, i) => Math.abs(timer - pausedConveyorTimers[i]) < 0.001), `paused conveyor timers moved from ${pausedConveyorTimers} to ${runtime.conveyorTimers}`);
await debug.pause();

await debug.jump(6);
await debug.enterGate("urgentPatch");
await waitForUpgrade();
await pickRegular();
await waitForPlaying();
await debug.pause();
const pauseUrgent = await page.locator("[data-pause-stage='true']").textContent();
assert(pauseUrgent.includes("Staging / QA") && pauseUrgent.includes("Стойки-укрытия и сканер автотестов"), `pause should show Staging rule, got ${pauseUrgent}`);
assert(pauseUrgent.includes("Срочный патч"), `pause should show urgent patch effect, got ${pauseUrgent}`);
await captureShot("stage_pause_desktop.png");
await debug.pause();

// --- Restart and menu reset ---
await debug.jump(11);
await debug.openGates();
await debug.enterGate("urgentPatch");
await waitForUpgrade();
await pickRegular();
await waitForPlaying();
assert((await debug.stage()).id === "preprod", "setup: preprod before restart");
assert((await debug.gate()).activeGateEffect === "urgentPatch", "setup: urgent patch before restart");
await debug.start();
await waitForTheme("dev");
hud = await debug.hud();
gateSnap = await debug.gate();
assert((await debug.stage()).id === "dev" && hud.stageId === "dev", "restart should return to Dev");
assert(hud.loop === 1 && hud.endless === false, `restart should return to loop 1, got loop=${hud.loop} endless=${hud.endless}`);
assert((await debug.covers()).length === 0 && envKinds(hud).length === 0, "restart should clear environment objects");
assert(gateSnap.gatePhase === false && gateSnap.gates.length === 0, "restart should clear gates");
assert(gateSnap.activeGateEffect == null && gateSnap.freeReroll === false, "restart should clear gate effects");

await debug.jump(16);
await debug.openGates();
await debug.enterGate("coffeeRoom");
await waitForPlaying();
await debug.title();
gateSnap = await debug.gate();
assert((await debug.stage()).id === "dev", "menu exit should reset the stage to Dev");
assert((await debug.hud()).loop === 1 && (await debug.hud()).endless === false, "menu exit should return to loop 1");
assert(gateSnap.covers.length === 0 && gateSnap.gates.length === 0, "menu exit should clear covers and gates");
assert(gateSnap.activeGateEffect == null && gateSnap.selectedGate == null, "menu exit should clear gate effects");
assert((await page.locator("[data-hud-stage='true']").count()) === 0, "stage HUD should hide in the menu");

// --- Narrow 390×844 layout ---
await debug.start();
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(250);
await debug.jump(6);
await waitForTheme("staging");
await waitUntil(async () => (await page.locator("[data-hud-stage-label='true']").count()) === 1, 2000, "mobile HUD stage label");
let mobile = await overflowX();
assert(mobile.overflowX <= 1 && mobile.bodyOverflowX <= 1, `mobile HUD must not overflow horizontally, ${JSON.stringify(mobile)}`);
let boxes = await hudBoxes();
assert(boxes.stage && boxes.stage.width > 0, "mobile HUD should show the stage indicator");
assert(boxes.stage.left >= -1 && boxes.stage.right <= 391, `mobile stage indicator should stay in viewport, ${JSON.stringify(boxes.stage)}`);
if (boxes.tokens && boxes.stage) {
  assert(!rectsOverlap(boxes.stage, boxes.tokens), `mobile stage indicator overlaps token wallet: ${JSON.stringify({ stage: boxes.stage, tokens: boxes.tokens })}`);
}
if (boxes.vitals && boxes.stage) {
  assert(!rectsOverlap(boxes.stage, boxes.vitals), `mobile stage indicator overlaps vitals: ${JSON.stringify({ stage: boxes.stage, vitals: boxes.vitals })}`);
}
await captureShot("stage_hud_mobile.png");

await debug.jump(5);
await debug.clearWave();
await waitForUpgrade();
mobile = await overflowX();
assert(mobile.overflowX <= 1 && mobile.bodyOverflowX <= 1, `mobile upgrade forecast must not overflow, ${JSON.stringify(mobile)}`);
boxes = await hudBoxes();
assert(boxes.forecast && boxes.forecast.width > 0, "mobile upgrade screen should show the threat forecast");
assert(boxes.forecastGates && boxes.forecastGates.width > 0, "mobile upgrade screen should show the gate forecast");
assert(boxes.forecast.left >= -1 && boxes.forecast.right <= 391, `mobile forecast should stay in viewport, ${JSON.stringify(boxes.forecast)}`);
await captureShot("stage_forecast_mobile.png");
await pickRegular();
await waitForGatePhase();
await waitUntil(async () => ((await page.locator("[data-hud-hint='true']").textContent()) ?? "").includes(GATE_HINT), 2000, "mobile gate hint");
await page.waitForTimeout(250);
mobile = await overflowX();
assert(mobile.overflowX <= 1 && mobile.bodyOverflowX <= 1, `mobile gate phase must not overflow, ${JSON.stringify(mobile)}`);
ink = await overlayInk();
assert(ink.ok && ink.opaque > 30, `mobile gate labels should be drawn, ink=${JSON.stringify(ink)}`);
assert(ink.minX >= 0 && ink.maxX <= ink.width && ink.minY >= 0 && ink.maxY <= ink.height, `mobile gate labels should stay on the overlay canvas, ink=${JSON.stringify(ink)}`);
boxes = await hudBoxes();
assert(boxes.hint && boxes.hint.width > 0, "mobile gate hint should be visible");
assert(boxes.hint.left >= -1 && boxes.hint.right <= 391, `mobile gate hint should stay in viewport, ${JSON.stringify(boxes.hint)}`);
await captureShot("stage_gates_mobile.png");

await debug.pause();
await waitUntil(async () => (await debug.deals()).state === "paused", 2000, "mobile pause");
mobile = await overflowX();
assert(mobile.overflowX <= 1 && mobile.bodyOverflowX <= 1, `mobile pause must not overflow, ${JSON.stringify(mobile)}`);
boxes = await hudBoxes();
assert(boxes.pause && boxes.pause.width > 0, "mobile pause should show the stage block");
assert(boxes.pause.left >= -1 && boxes.pause.right <= 391, `mobile pause stage block should stay in viewport, ${JSON.stringify(boxes.pause)}`);
await captureShot("stage_pause_mobile.png");
await debug.pause();

if (consoleErrors.length) fail(`console error(s): ${consoleErrors[0]}`);

await browser.close();
server.close();
console.log("VERIFY STAGES OK: waves, arena rules, gates, HUD, pause, reset, and mobile layout passed");
