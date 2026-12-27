/**
 * Regression check for render jitter:
 * - pausing with leftover camera shake must not keep the camera oscillating
 * - shake must decay while paused
 *
 * Usage: npm run build && node scripts/verify-jitter.mjs
 * Headless by default (CI-safe). Set HEADED=1 to launch a visible browser.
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
  console.error("VERIFY JITTER FAIL: no build output — run `npm run build` first");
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
  console.error("VERIFY JITTER FAIL:", msg);
  server.close();
  process.exit(1);
};

await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const headed = process.env.HEADED === "1" || process.env.HEADED === "true";
const browser = await chromium.launch({
  headless: !headed,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const consoleErrors = [];
page.on("pageerror", (e) => consoleErrors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });

await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle" });
await page.waitForFunction(() => window.__GAME_READY__ === true, null, { timeout: 15000 });
await page.evaluate(() => window.__fridayGame.setQuality("low"));
await page.keyboard.press("Space");
await page.waitForTimeout(400);

await page.evaluate(() => {
  window.__fridayGame.shake = 0.9;
  window.__fridayGame.togglePause();
});
await page.waitForFunction(() => window.__fridayGame.shake <= 0.001, null, { timeout: 8000 });
await page.waitForTimeout(1200);

const paused = await page.evaluate(async () => {
  const g = window.__fridayGame;
  const samples = [];
  const start = performance.now();
  await new Promise((resolve) => {
    const tick = (now) => {
      samples.push({
        shake: g.shake,
        x: g.camera.position.x,
        y: g.camera.position.y,
        z: g.camera.position.z,
        state: g.state,
      });
      if (now - start >= 1600) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const xs = samples.map((s) => s.x);
  const ys = samples.map((s) => s.y);
  const zs = samples.map((s) => s.z);
  return {
    state: samples[0]?.state,
    frames: samples.length,
    shakeStart: samples[0]?.shake ?? 0,
    shakeEnd: samples[samples.length - 1]?.shake ?? 0,
    rangeX: Math.max(...xs) - Math.min(...xs),
    rangeY: Math.max(...ys) - Math.min(...ys),
    rangeZ: Math.max(...zs) - Math.min(...zs),
  };
});

if (paused.state !== "paused") fail(`expected paused state, got ${paused.state}`);
if (paused.shakeEnd > 0.05) fail(`shake did not decay while paused (start=${paused.shakeStart}, end=${paused.shakeEnd})`);
if (paused.rangeX > 0.02 || paused.rangeY > 0.02 || paused.rangeZ > 0.02) {
  fail(`paused camera kept oscillating (range ${paused.rangeX.toFixed(3)}, ${paused.rangeY.toFixed(3)}, ${paused.rangeZ.toFixed(3)})`);
}

await page.evaluate(() => window.__fridayGame.resumeRun());
await page.keyboard.down("KeyW");
await page.waitForTimeout(500);
await page.keyboard.up("KeyW");
const playing = await page.evaluate(() => window.__fridayGame.state);
if (playing !== "playing") fail(`expected playing after resume, got ${playing}`);

if (consoleErrors.length) fail(`console error(s): ${consoleErrors[0]}`);

await browser.close();
server.close();
console.log("VERIFY JITTER OK: paused camera settled and shake decayed", paused);
