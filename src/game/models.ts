import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getStage, type StageId, type StageVisualTheme } from './stages';

type Rgb = [number, number, number];

function colorize(geom: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const g = geom.index ? geom.toNonIndexed() : geom;
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  }
  return g;
}

function part(
  geom: THREE.BufferGeometry,
  hex: number,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): THREE.BufferGeometry {
  geom.scale(sx, sy, sz);
  if (rx || ry || rz) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz));
    geom.applyMatrix4(m);
  }
  geom.translate(x, y, z);
  return colorize(geom, hex);
}

function merged(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(parts, false)!;
  g.computeBoundingSphere();
  return g;
}

/** NullPointer bug: spiky coral blob with angry lime eyes on +Z. */
export function buildNullBugGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(part(new THREE.SphereGeometry(0.95, 10, 8), 0xf43f5e, 0, 0.85, 0, 0, 0, 0, 1.12, 0.86, 1.12));
  parts.push(part(new THREE.CylinderGeometry(0.85, 1.02, 0.34, 10), 0x6b1030, 0, 0.3, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    parts.push(
      part(
        new THREE.ConeGeometry(0.22, 0.75, 5),
        0xb91c4c,
        Math.sin(a) * 1.02,
        0.9,
        Math.cos(a) * 1.02,
        Math.cos(a) * 1.15,
        0,
        -Math.sin(a) * 1.15,
      ),
    );
  }
  // Eyes
  parts.push(part(new THREE.SphereGeometry(0.23, 8, 6), 0xd9ff66, -0.36, 1.0, 0.88));
  parts.push(part(new THREE.SphereGeometry(0.23, 8, 6), 0xd9ff66, 0.36, 1.0, 0.88));
  parts.push(part(new THREE.BoxGeometry(0.42, 0.12, 0.2), 0x4c0519, -0.36, 1.24, 0.9, 0, 0, -0.35));
  parts.push(part(new THREE.BoxGeometry(0.42, 0.12, 0.2), 0x4c0519, 0.36, 1.24, 0.9, 0, 0, 0.35));
  return merged(parts);
}

/** Deadline kamikaze: arrow-nosed runner with a ticking clock ring. */
export function buildRunnerGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(part(new THREE.ConeGeometry(0.95, 2.2, 4), 0xff9f1c, 0, 0.8, 0.2, Math.PI / 2, Math.PI / 4, 0, 1.15, 1, 0.85));
  parts.push(part(new THREE.TorusGeometry(0.58, 0.11, 8, 16), 0xfff1d6, 0, 1.32, -0.2, Math.PI / 2, 0, 0));
  parts.push(part(new THREE.CylinderGeometry(0.46, 0.46, 0.1, 12), 0xff3b30, 0, 1.3, -0.2));
  parts.push(part(new THREE.BoxGeometry(0.1, 0.14, 0.42), 0x1a0b00, 0, 1.38, -0.05));
  parts.push(part(new THREE.BoxGeometry(0.34, 0.14, 0.1), 0x1a0b00, 0.13, 1.38, -0.2));
  parts.push(part(new THREE.BoxGeometry(1.7, 0.22, 0.5), 0x7c2d12, 0, 0.26, -0.25));
  return merged(parts);
}

/** Merge conflict: heavy magenta cube with bracket braces. */
export function buildMergeGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(part(new THREE.BoxGeometry(1.85, 1.7, 1.85), 0xd946ef, 0, 1.0, 0, 0, Math.PI / 4, 0));
  parts.push(part(new THREE.BoxGeometry(1.45, 1.45, 1.45), 0x86198f, 0, 1.0, 0, 0, Math.PI / 4, 0));
  // Glowing conflict braces on top
  parts.push(part(new THREE.BoxGeometry(0.2, 0.2, 1.1), 0x67e8f9, -0.42, 1.92, 0, 0, 0.3, 0));
  parts.push(part(new THREE.BoxGeometry(0.2, 0.2, 1.1), 0x67e8f9, 0.42, 1.92, 0, 0, -0.3, 0));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      parts.push(part(new THREE.BoxGeometry(0.34, 2.0, 0.34), 0x4a044e, sx * 1.0, 1.0, sz * 0.2));
    }
  }
  parts.push(part(new THREE.BoxGeometry(1.2, 0.26, 0.22), 0xff4b63, 0, 1.2, 1.28));
  return merged(parts);
}

/** DDoS packet drone: hovering cyan octahedron with antenna. */
export function buildDroneEnemyGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(part(new THREE.OctahedronGeometry(0.95, 0), 0x22d3ee, 0, 1.25, 0, 0, 0, 0, 1, 1.1, 1));
  parts.push(part(new THREE.TorusGeometry(1.15, 0.11, 6, 18), 0x0e7490, 0, 1.2, 0, Math.PI / 2, 0, 0));
  parts.push(part(new THREE.CylinderGeometry(0.08, 0.08, 0.8, 5), 0xe0f2fe, 0, 2.15, 0));
  parts.push(part(new THREE.SphereGeometry(0.2, 8, 6), 0xff3fb4, 0, 2.6, 0));
  parts.push(part(new THREE.SphereGeometry(0.34, 8, 6), 0xff3fb4, 0, 1.2, 0.85));
  return merged(parts);
}

export function buildKeycapGeometry(): THREE.BufferGeometry {
  return merged([
    part(new THREE.CylinderGeometry(0.34, 0.42, 0.22, 8), 0xdbeafe, 0, 0, 0),
    part(new THREE.CylinderGeometry(0.27, 0.3, 0.08, 8), 0xffffff, 0, 0.14, 0),
  ]);
}

export function buildEnemyBulletGeometry(): THREE.BufferGeometry {
  return merged([
    part(new THREE.IcosahedronGeometry(0.42, 0), 0xff3fb4, 0, 0, 0),
    part(new THREE.TorusGeometry(0.58, 0.06, 6, 12), 0xff8cc6, 0, 0, 0, Math.PI / 2, 0, 0),
  ]);
}

export function buildShardGeometry(): THREE.BufferGeometry {
  return part(new THREE.OctahedronGeometry(0.34, 0), 0xffffff, 0, 0, 0, 0, 0, 0, 1, 1.4, 1);
}

export function buildCoffeeGeometry(): THREE.BufferGeometry {
  return merged([
    part(new THREE.CylinderGeometry(0.36, 0.28, 0.8, 10), 0xff6b35, 0, 0.4, 0),
    part(new THREE.CylinderGeometry(0.39, 0.39, 0.14, 10), 0xfff7ed, 0, 0.86, 0),
    part(new THREE.TorusGeometry(0.24, 0.06, 6, 10), 0xfff7ed, 0.36, 0.48, 0, 0, Math.PI / 2, 0),
  ]);
}

export function buildDuckGeometry(): THREE.BufferGeometry {
  return merged([
    part(new THREE.SphereGeometry(0.52, 12, 10), 0xffd43b, 0, 0, 0, 0, 0, 0, 1.2, 0.95, 1.35),
    part(new THREE.SphereGeometry(0.36, 12, 10), 0xffe066, 0, 0.55, 0.42),
    part(new THREE.ConeGeometry(0.16, 0.38, 6), 0xff7b00, 0, 0.5, 0.85, Math.PI / 2, 0, 0),
    part(new THREE.SphereGeometry(0.06, 6, 5), 0x111827, -0.22, 0.63, 0.66),
    part(new THREE.SphereGeometry(0.06, 6, 5), 0x111827, 0.22, 0.63, 0.66),
    part(new THREE.ConeGeometry(0.22, 0.42, 6), 0xfbbf24, 0, 0.22, -0.68, -Math.PI / 3, 0, 0),
  ]);
}

export function buildCompanionDroneGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [
    part(new THREE.BoxGeometry(0.8, 0.42, 0.8), 0x33e6dc, 0, 0, 0, 0, Math.PI / 4, 0),
    part(new THREE.SphereGeometry(0.28, 8, 6), 0xc6ff3e, 0, -0.12, 0.3),
  ];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      parts.push(part(new THREE.BoxGeometry(0.12, 0.1, 0.75), 0xe2e8f0, sx * 0.42, 0.12, sz * 0.42, 0, sx * sz * 0.78, 0));
      parts.push(part(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 8), 0x0f172a, sx * 0.68, 0.24, sz * 0.68));
    }
  }
  return merged(parts);
}

export interface PlayerRig {
  root: THREE.Group;
  body: THREE.Group;
  gun: THREE.Group;
  gunGlow: THREE.Mesh;
  antennaTip: THREE.Mesh;
  visorMat: THREE.MeshStandardMaterial;
}

export function buildPlayerRig(): PlayerRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const shellMat = new THREE.MeshStandardMaterial({ color: 0xe8f0f2, roughness: 0.32, metalness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b2c40, roughness: 0.45, metalness: 0.45 });
  const coralMat = new THREE.MeshStandardMaterial({ color: 0xff4b63, roughness: 0.4, emissive: 0x3a0710 });
  const limeMat = new THREE.MeshStandardMaterial({ color: 0xc6ff3e, emissive: 0x7fb51c, emissiveIntensity: 0.9, roughness: 0.3 });
  const cyanGlow = new THREE.MeshStandardMaterial({ color: 0x33e6dc, emissive: 0x33e6dc, emissiveIntensity: 1.5, roughness: 0.2 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x0b1c2c, emissive: 0x0e6f78, emissiveIntensity: 0.8, roughness: 0.15 });

  // Hover ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.12, 10, 28), cyanGlow);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.24;
  body.add(ring);

  const hoverDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.5, 0.22, 20), darkMat);
  hoverDisc.position.y = 0.36;
  body.add(hoverDisc);

  // Torso capsule
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.74, 0.55, 6, 14), darkMat);
  torso.position.y = 1.15;
  body.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.46, 0.2), limeMat);
  chest.position.set(0, 1.18, 0.66);
  body.add(chest);

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.98, 1.12), shellMat);
  head.position.set(0, 2.08, 0);
  body.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.56, 0.14), visorMat);
  visor.position.set(0, 2.1, 0.53);
  body.add(visor);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.06), limeMat);
    eye.position.set(sx * 0.27, 2.12, 0.61);
    body.add(eye);

    // Headphones
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 12), coralMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(sx * 0.76, 2.12, 0);
    body.add(cup);
  }

  // Headband
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.07, 8, 20, Math.PI), coralMat);
  band.position.set(0, 2.18, 0);
  body.add(band);

  // Mic boom
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.65, 6), shellMat);
  mic.rotation.z = -0.9;
  mic.rotation.x = 0.8;
  mic.position.set(0.58, 1.86, 0.38);
  body.add(mic);

  // Antenna
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.55, 6), darkMat);
  ant.position.set(-0.36, 2.82, -0.2);
  body.add(ant);
  const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), limeMat);
  antennaTip.position.set(-0.36, 3.12, -0.2);
  body.add(antennaTip);

  // Keyboard blaster on right arm
  const gun = new THREE.Group();
  gun.position.set(1.02, 1.28, 0.35);
  const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 1.15), darkMat);
  gunBody.position.z = 0.2;
  gun.add(gunBody);
  const gunGlow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.24), limeMat);
  gunGlow.position.set(0, 0.2, 0.62);
  gun.add(gunGlow);
  for (let i = 0; i < 3; i++) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.26), shellMat);
    cap.position.set(0, 0.22, -0.15 + i * 0.3);
    gun.add(cap);
  }
  body.add(gun);

  // Coffee thermos in left hand
  const thermos = new THREE.Group();
  thermos.position.set(-1.0, 1.15, 0.3);
  const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.72, 12), coralMat);
  thermos.add(cupBody);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.14, 12), shellMat);
  lid.position.y = 0.42;
  thermos.add(lid);
  body.add(thermos);

  return { root, body, gun, gunGlow, antennaTip, visorMat };
}

export interface BossRig {
  root: THREE.Group;
  body: THREE.Group;
  screenMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
  legs: THREE.Mesh[];
}

export function buildBossRig(): BossRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const steel = new THREE.MeshStandardMaterial({ color: 0x2a3b4f, roughness: 0.32, metalness: 0.68 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x111a26, roughness: 0.5, metalness: 0.5 });
  const redGlow = new THREE.MeshStandardMaterial({ color: 0xff2e4c, emissive: 0xff1e3c, emissiveIntensity: 1.8 });
  const amber = new THREE.MeshStandardMaterial({ color: 0xffb020, emissive: 0xff8c00, emissiveIntensity: 1.2 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.6, 4.6, 2.5), steel);
  chassis.position.y = 3.2;
  body.add(chassis);

  // Server rack slots with LEDs on sides
  for (let i = 0; i < 6; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(3.72, 0.14, 1.8), dark);
    slot.position.set(0, 1.5 + i * 0.62, 0);
    body.add(slot);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.2), i % 2 ? amber : redGlow);
    led.position.set(1.82, 1.7 + i * 0.62, 0.7);
    body.add(led);
  }

  // Error face screen
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#16040a';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ff2e4c';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 240);
  ctx.fillStyle = '#ff2e4c';
  ctx.font = 'bold 44px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ERROR', 128, 68);
  // Angry eyes
  ctx.fillRect(50, 96, 52, 26);
  ctx.fillRect(154, 96, 52, 26);
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(66, 102, 20, 16);
  ctx.fillRect(170, 102, 20, 16);
  ctx.fillStyle = '#ff2e4c';
  ctx.font = 'bold 58px monospace';
  ctx.fillText('404', 128, 190);
  ctx.font = 'bold 20px monospace';
  ctx.fillText('LEGACY CORE', 128, 226);
  const tex = new THREE.CanvasTexture(canvas);
  const screenMat = new THREE.MeshBasicMaterial({ map: tex });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.9), screenMat);
  screen.position.set(0, 3.45, 1.28);
  body.add(screen);

  // Floppy crown (3 disks)
  for (let i = -1; i <= 1; i++) {
    const floppy = new THREE.Group();
    const disk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.22), dark);
    floppy.add(disk);
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.25), steel);
    shutter.position.y = 0.28;
    floppy.add(shutter);
    floppy.position.set(i * 1.15, 5.95 + (i === 0 ? 0.25 : 0), 0.1);
    floppy.rotation.z = -i * 0.28;
    body.add(floppy);
  }

  // USB horns
  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.6, 6), redGlow);
    horn.position.set(sx * 2.1, 5.2, 0);
    horn.rotation.z = -sx * 0.55;
    body.add(horn);
  }

  // Legs
  const legs: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.4, 1.3), dark);
    leg.position.set(sx * 1.05, 0.7, 0);
    body.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.28, 1.6), redGlow);
    foot.position.set(sx * 1.05, 0.14, 0.12);
    body.add(foot);
    legs.push(leg);
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 3.25, 40),
    new THREE.MeshBasicMaterial({ color: 0xff2e4c, transparent: true, opacity: 0.7, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  root.add(ring);

  root.visible = false;
  return { root, body, screenMat, ring, legs };
}

function createCircuitCanvases(): {
  mapCanvas: HTMLCanvasElement;
  emissiveCanvas: HTMLCanvasElement;
  map: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const size = 1024;
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = mapCanvas.height = size;
  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = emissiveCanvas.height = size;
  const map = new THREE.CanvasTexture(mapCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const emissive = new THREE.CanvasTexture(emissiveCanvas);
  emissive.colorSpace = THREE.SRGBColorSpace;
  return { mapCanvas, emissiveCanvas, map, emissive };
}

function paintCircuitTexture(
  mapCanvas: HTMLCanvasElement,
  emissiveCanvas: HTMLCanvasElement,
  theme: StageVisualTheme,
): void {
  const size = mapCanvas.width;
  const ctx = mapCanvas.getContext('2d')!;
  const paint = theme.floorPaint;
  ctx.fillStyle = paint.fill;
  ctx.fillRect(0, 0, size, size);

  const ex = emissiveCanvas.getContext('2d')!;
  ex.fillStyle = '#000000';
  ex.fillRect(0, 0, size, size);

  // Fine grid
  ctx.strokeStyle = paint.grid;
  ctx.lineWidth = 1;
  for (let i = 0; i <= size; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Deterministic circuit traces
  let seed = 90210;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 64; i++) {
    let x = rnd() * size;
    let y = rnd() * size;
    ex.strokeStyle = i % 3 === 0 ? paint.nodeEmissive : paint.traceAlt;
    ctx.strokeStyle = paint.trace;
    ex.lineWidth = 3;
    ctx.lineWidth = 2;
    ex.beginPath();
    ctx.beginPath();
    ex.moveTo(x, y);
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      const len = 40 + rnd() * 110;
      if (s % 2 === 0) x += rnd() > 0.5 ? len : -len;
      else y += rnd() > 0.5 ? len : -len;
      ex.lineTo(x, y);
      ctx.lineTo(x, y);
    }
    ex.stroke();
    ctx.stroke();
    ex.fillStyle = paint.nodeEmissive;
    ex.beginPath();
    ex.arc(x, y, 5, 0, Math.PI * 2);
    ex.fill();
    ctx.fillStyle = paint.node;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Concentric arena markings + center badge
  ctx.strokeStyle = paint.ring;
  ctx.lineWidth = 5;
  for (const r of [130, 280, 455]) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = paint.labelFill;
  ctx.font = theme.floorLabel.length > 4 ? 'bold 46px monospace' : 'bold 54px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(theme.floorLabel, size / 2, size / 2 + 18);
  ctx.fillStyle = paint.subtitleFill;
  ctx.font = 'bold 18px monospace';
  ctx.fillText('1010  ·  DEPLOY ZONE  ·  0110', size / 2, size / 2 + 52);
}

function floorPaintKey(theme: StageVisualTheme): string {
  const p = theme.floorPaint;
  return [
    theme.id,
    theme.floorLabel,
    p.fill,
    p.grid,
    p.trace,
    p.traceAlt,
    p.node,
    p.nodeEmissive,
    p.ring,
    p.labelFill,
    p.subtitleFill,
  ].join('|');
}

function makeServerTextures(): { map: THREE.CanvasTexture; emissive: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#15253a';
  ctx.fillRect(0, 0, 128, 256);

  const e = document.createElement('canvas');
  e.width = 128;
  e.height = 256;
  const ex = e.getContext('2d')!;
  ex.fillStyle = '#000';
  ex.fillRect(0, 0, 128, 256);

  for (let row = 0; row < 10; row++) {
    const y = 8 + row * 24;
    ctx.fillStyle = '#0b1524';
    ctx.fillRect(8, y, 112, 18);
    for (let j = 0; j < 6; j++) {
      ctx.fillStyle = '#1e334d';
      ctx.fillRect(14 + j * 13, y + 5, 8, 8);
    }
    const colors = ['#33e6dc', '#c6ff3e', '#ff4b63', '#ffa928'];
    const col = colors[row % 4];
    ex.fillStyle = col;
    ex.fillRect(102, y + 6, 5, 5);
    ex.fillRect(111, y + 6, 5, 5);
    ctx.fillStyle = col;
    ctx.fillRect(102, y + 6, 5, 5);
    ctx.fillRect(111, y + 6, 5, 5);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissive = new THREE.CanvasTexture(e);
  emissive.colorSpace = THREE.SRGBColorSpace;
  return { map, emissive };
}

export interface EnvironmentRig {
  group: THREE.Group;
  dataCubes: THREE.InstancedMesh;
  dataSeeds: Float32Array;
  beaconMat: THREE.MeshStandardMaterial;
  dummy: THREE.Object3D;
  floorMat: THREE.MeshStandardMaterial;
  floorMap: THREE.CanvasTexture;
  floorEmissiveMap: THREE.CanvasTexture;
  floorMapCanvas: HTMLCanvasElement;
  floorEmissiveCanvas: HTMLCanvasElement;
  floorPaintKey: string;
  underMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
  rim2Mat: THREE.MeshStandardMaterial;
  rackMat: THREE.MeshStandardMaterial;
  rackMap: THREE.CanvasTexture;
  rackEmissiveMap: THREE.CanvasTexture;
  buildingMat: THREE.MeshStandardMaterial;
  dataCubeMat: THREE.MeshBasicMaterial;
}

export function applyEnvironmentTheme(
  env: EnvironmentRig,
  theme: StageVisualTheme,
  options: { redrawFloor?: boolean } = {},
): void {
  env.floorMat.emissive.setHex(theme.floorEmissive);
  env.floorMat.emissiveIntensity = theme.floorEmissiveIntensity;
  env.underMat.color.setHex(theme.underColor);
  env.rimMat.color.setHex(theme.rimColor);
  env.rimMat.emissive.setHex(theme.rimEmissive);
  env.rimMat.emissiveIntensity = theme.rimIntensity;
  env.rim2Mat.color.setHex(theme.rim2Color);
  env.rim2Mat.emissive.setHex(theme.rim2Emissive);
  env.rim2Mat.emissiveIntensity = theme.rim2Intensity;
  env.rackMat.emissive.setHex(theme.rackEmissive);
  env.rackMat.emissiveIntensity = theme.rackEmissiveIntensity;
  env.beaconMat.color.setHex(theme.beaconColor);
  env.beaconMat.emissive.setHex(theme.beaconEmissive);
  env.buildingMat.color.setHex(theme.buildingColor);
  env.buildingMat.emissive.setHex(theme.buildingEmissive);
  env.buildingMat.emissiveIntensity = theme.buildingEmissiveIntensity;
  env.dataCubeMat.color.setHex(theme.dataCubeColor);
  env.dataCubeMat.opacity = theme.dataCubeOpacity;

  const nextKey = floorPaintKey(theme);
  if (options.redrawFloor || env.floorPaintKey !== nextKey) {
    paintCircuitTexture(env.floorMapCanvas, env.floorEmissiveCanvas, theme);
    env.floorMap.needsUpdate = true;
    env.floorEmissiveMap.needsUpdate = true;
    env.floorPaintKey = nextKey;
  }
}

export function buildEnvironment(stageId: StageId = 'dev'): EnvironmentRig {
  const group = new THREE.Group();
  const theme = getStage(stageId).visualTheme;

  const canvases = createCircuitCanvases();
  paintCircuitTexture(canvases.mapCanvas, canvases.emissiveCanvas, theme);
  const floorMat = new THREE.MeshStandardMaterial({
    map: canvases.map,
    emissiveMap: canvases.emissive,
    emissive: theme.floorEmissive,
    emissiveIntensity: theme.floorEmissiveIntensity,
    roughness: 0.72,
    metalness: 0.25,
  });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(25.2, 26.4, 1.3, 64), floorMat);
  floor.position.y = -0.65;
  group.add(floor);

  const underMat = new THREE.MeshStandardMaterial({ color: theme.underColor, roughness: 0.85, metalness: 0.3 });
  const under = new THREE.Mesh(new THREE.CylinderGeometry(26.4, 22, 2.6, 32), underMat);
  under.position.y = -2.6;
  group.add(under);

  const rimMat = new THREE.MeshStandardMaterial({
    color: theme.rimColor,
    emissive: theme.rimEmissive,
    emissiveIntensity: theme.rimIntensity,
  });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(25.25, 0.2, 10, 96), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.06;
  group.add(rim);

  const rim2Mat = new THREE.MeshStandardMaterial({
    color: theme.rim2Color,
    emissive: theme.rim2Emissive,
    emissiveIntensity: theme.rim2Intensity,
  });
  const rim2 = new THREE.Mesh(new THREE.TorusGeometry(26.3, 0.12, 8, 96), rim2Mat);
  rim2.rotation.x = Math.PI / 2;
  rim2.position.y = -0.4;
  group.add(rim2);

  // Server racks ring
  const srv = makeServerTextures();
  const rackCount = 12;
  const rackMat = new THREE.MeshStandardMaterial({
    map: srv.map,
    emissiveMap: srv.emissive,
    emissive: theme.rackEmissive,
    emissiveIntensity: theme.rackEmissiveIntensity,
    roughness: 0.55,
    metalness: 0.4,
  });
  const racks = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 6.8, 3.2), rackMat, rackCount);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: theme.beaconColor,
    emissive: theme.beaconEmissive,
    emissiveIntensity: 1.6,
  });
  const beacons = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 8), beaconMat, rackCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < rackCount; i++) {
    const a = (i / rackCount) * Math.PI * 2 + Math.PI / 12;
    const r = 29.5;
    const hScale = 0.8 + ((i * 37) % 5) * 0.13;
    dummy.position.set(Math.sin(a) * r, 3.4 * hScale - 1.2, Math.cos(a) * r);
    dummy.rotation.set(0, a + Math.PI, 0);
    dummy.scale.set(1, hScale, 1);
    dummy.updateMatrix();
    racks.setMatrixAt(i, dummy.matrix);

    dummy.position.y = 6.8 * hScale - 1.0;
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    beacons.setMatrixAt(i, dummy.matrix);
  }
  group.add(racks, beacons);

  // Distant data-city skyline
  const buildingCount = 42;
  const buildingMat = new THREE.MeshStandardMaterial({
    map: srv.map,
    emissiveMap: srv.emissive,
    emissive: theme.buildingEmissive,
    emissiveIntensity: theme.buildingEmissiveIntensity,
    color: theme.buildingColor,
    roughness: 0.8,
  });
  const buildings = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), buildingMat, buildingCount);
  for (let i = 0; i < buildingCount; i++) {
    const a = (i / buildingCount) * Math.PI * 2;
    const r = 46 + ((i * 53) % 19);
    const h = 12 + ((i * 29) % 26);
    const w = 4 + ((i * 17) % 4);
    dummy.position.set(Math.sin(a) * r, h / 2 - 6, Math.cos(a) * r);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(w, h, w);
    dummy.updateMatrix();
    buildings.setMatrixAt(i, dummy.matrix);
  }
  group.add(buildings);

  // Floating data cubes in background
  const dataCount = 44;
  const dataCubeMat = new THREE.MeshBasicMaterial({
    color: theme.dataCubeColor,
    transparent: true,
    opacity: theme.dataCubeOpacity,
  });
  const dataCubes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), dataCubeMat, dataCount);
  const dataSeeds = new Float32Array(dataCount * 4);
  for (let i = 0; i < dataCount; i++) {
    dataSeeds[i * 4] = i * 2.39996; // golden angle
    dataSeeds[i * 4 + 1] = 27 + ((i * 31) % 16);
    dataSeeds[i * 4 + 2] = (i * 7.3) % 18;
    dataSeeds[i * 4 + 3] = 0.6 + ((i * 13) % 10) * 0.08;
  }
  group.add(dataCubes);

  return {
    group,
    dataCubes,
    dataSeeds,
    beaconMat,
    dummy: new THREE.Object3D(),
    floorMat,
    floorMap: canvases.map,
    floorEmissiveMap: canvases.emissive,
    floorMapCanvas: canvases.mapCanvas,
    floorEmissiveCanvas: canvases.emissiveCanvas,
    floorPaintKey: floorPaintKey(theme),
    underMat,
    rimMat,
    rim2Mat,
    rackMat,
    rackMap: srv.map,
    rackEmissiveMap: srv.emissive,
    buildingMat,
    dataCubeMat,
  };
}

export function updateEnvironment(env: EnvironmentRig, t: number): void {
  const dummy = env.dummy;
  for (let i = 0; i < env.dataSeeds.length / 4; i++) {
    const a = env.dataSeeds[i * 4] + t * 0.04;
    const r = env.dataSeeds[i * 4 + 1];
    const y = ((env.dataSeeds[i * 4 + 2] + t * env.dataSeeds[i * 4 + 3]) % 20) - 2;
    dummy.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    dummy.rotation.set(t * 0.7 + i, t * 0.5, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    env.dataCubes.setMatrixAt(i, dummy.matrix);
  }
  env.dataCubes.instanceMatrix.needsUpdate = true;
  env.beaconMat.emissiveIntensity = 1.2 + Math.sin(t * 4) * 0.5;
}

/** Staging server rack cover: 3.2 x 1.6 footprint, ~4 units tall. */
export function buildServerRackGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(part(new THREE.BoxGeometry(3.2, 3.7, 1.6), 0x1b3344, 0, 1.95, 0));
  parts.push(part(new THREE.BoxGeometry(3.28, 0.18, 1.68), 0x0f2230, 0, 3.86, 0));
  parts.push(part(new THREE.BoxGeometry(3.28, 0.16, 1.68), 0x0b1a26, 0, 0.12, 0));
  for (let i = 0; i < 5; i++) {
    const y = 0.55 + i * 0.62;
    parts.push(part(new THREE.BoxGeometry(2.85, 0.42, 0.08), 0x123044, 0, y, 0.82));
    parts.push(part(new THREE.BoxGeometry(0.18, 0.12, 0.06), i % 2 === 0 ? 0xd4ff4a : 0x33e6dc, -1.15, y, 0.88));
    parts.push(part(new THREE.BoxGeometry(0.18, 0.12, 0.06), 0xffd43b, 1.15, y, 0.88));
  }
  parts.push(part(new THREE.BoxGeometry(0.12, 3.5, 1.45), 0x24485c, -1.52, 1.95, 0));
  parts.push(part(new THREE.BoxGeometry(0.12, 3.5, 1.45), 0x24485c, 1.52, 1.95, 0));
  return merged(parts);
}

/** Production corner column, similar footprint to a staging rack. */
export function buildProdColumnGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(part(new THREE.BoxGeometry(3.2, 4.05, 1.6), 0x6a2430, 0, 2.05, 0));
  parts.push(part(new THREE.BoxGeometry(3.36, 0.22, 1.76), 0x8a3040, 0, 4.12, 0));
  parts.push(part(new THREE.BoxGeometry(3.36, 0.2, 1.76), 0x3a1018, 0, 0.12, 0));
  parts.push(part(new THREE.BoxGeometry(2.4, 0.18, 0.12), 0xff2e4c, 0, 3.35, 0.82));
  parts.push(part(new THREE.BoxGeometry(2.4, 0.18, 0.12), 0xff4b63, 0, 2.15, 0.82));
  parts.push(part(new THREE.BoxGeometry(0.22, 3.6, 0.22), 0xff2e4c, -1.35, 2.0, 0.62));
  parts.push(part(new THREE.BoxGeometry(0.22, 3.6, 0.22), 0xff2e4c, 1.35, 2.0, 0.62));
  return merged(parts);
}

/** Deploy gate portal: ring on a short pedestal, readable from the twin-stick camera. */
export function buildGateGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(part(new THREE.CylinderGeometry(1.55, 1.75, 0.28, 18), 0x1a2433, 0, 0.14, 0));
  parts.push(part(new THREE.TorusGeometry(1.35, 0.16, 8, 24), 0xffffff, 0, 1.55, 0, Math.PI / 2, 0, 0));
  parts.push(part(new THREE.TorusGeometry(1.05, 0.08, 8, 20), 0xffffff, 0, 1.55, 0, Math.PI / 2, 0, 0));
  parts.push(part(new THREE.CircleGeometry(0.95, 20), 0xffffff, 0, 1.55, 0, Math.PI / 2, 0, 0));
  parts.push(part(new THREE.BoxGeometry(0.22, 1.5, 0.22), 0x8aa0b8, -1.35, 0.85, 0));
  parts.push(part(new THREE.BoxGeometry(0.22, 1.5, 0.22), 0x8aa0b8, 1.35, 0.85, 0));
  return merged(parts);
}

/** Ground ring used by canary burning zones — unit radius, laid on XZ. */
export function buildCanaryZoneRingGeometry(): THREE.BufferGeometry {
  const geo = new THREE.RingGeometry(0.78, 1, 40);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/** Soft fill disc for canary burning zones — unit radius, laid on XZ. */
export function buildCanaryZoneDiscGeometry(): THREE.BufferGeometry {
  const geo = new THREE.CircleGeometry(1, 32);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/** Short lime flame column for canary burning zones. */
export function buildCanaryZoneFlameGeometry(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.42, 0.92, 1, 10, 1, true);
  geo.translate(0, 0.5, 0);
  return geo;
}

export function makeBlobShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(0,0,0,0.62)');
  g.addColorStop(0.65, 'rgba(0,0,0,0.32)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export type { Rgb };

/** Shield-bearer: armored crimson hex chassis with a tall cyan-edged frontal riot shield (+Z). */
export function buildShieldBugGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(part(new THREE.CylinderGeometry(1.15, 1.35, 1.45, 6), 0x9f1239, 0, 0.85, -0.15));
  parts.push(part(new THREE.CylinderGeometry(0.85, 1.0, 0.35, 6), 0x4c0519, 0, 1.7, -0.15));
  // Red glowing eye visor
  parts.push(part(new THREE.BoxGeometry(1.15, 0.22, 0.25), 0xffb020, 0, 1.72, 0.62));
  // Heavy riot shield on +Z (centered so facing = +Z)
  parts.push(part(new THREE.BoxGeometry(2.45, 1.85, 0.24), 0x164e63, 0, 1.12, 1.32));
  parts.push(part(new THREE.BoxGeometry(2.12, 1.52, 0.12), 0x67e8f9, 0, 1.12, 1.48));
  parts.push(part(new THREE.BoxGeometry(1.75, 1.22, 0.12), 0x0e7490, 0, 1.12, 1.55));
  parts.push(part(new THREE.BoxGeometry(0.26, 1.5, 0.18), 0xe0f2fe, 0, 1.12, 1.62));
  // Armored treads on sides
  for (const sx of [-1, 1]) {
    parts.push(part(new THREE.BoxGeometry(0.48, 0.62, 1.8), 0x1e293b, sx * 1.2, 0.32, -0.1));
  }
  return merged(parts);
}

/** Rootkit: levitating violet cyber-obelisk with summoning rings and magenta core. */
export function buildRootkitGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(part(new THREE.ConeGeometry(0.95, 2.4, 6), 0x581c87, 0, 1.45, 0, 0, 0, Math.PI));
  parts.push(part(new THREE.ConeGeometry(0.7, 1.5, 6), 0x9333ea, 0, 2.45, 0));
  parts.push(part(new THREE.TorusGeometry(1.3, 0.12, 6, 18), 0xc084fc, 0, 1.3, 0, Math.PI / 2, 0, 0));
  parts.push(part(new THREE.TorusGeometry(0.95, 0.09, 6, 16), 0x33e6dc, 0, 2.15, 0, Math.PI / 2.3, 0.4, 0));
  parts.push(part(new THREE.OctahedronGeometry(0.42, 0), 0xff3fb4, 0, 1.55, 0.78));
  parts.push(part(new THREE.SphereGeometry(0.25, 8, 6), 0xe879f9, 0, 3.32, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    parts.push(part(new THREE.OctahedronGeometry(0.24, 0), 0x33e6dc, Math.sin(a) * 1.45, 2.1, Math.cos(a) * 1.45));
  }
  return merged(parts);
}

/** Broken pipeline node: cyan chassis with amber conduit rings and a cracked core. */
export function buildPipelineNodeGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(part(new THREE.CylinderGeometry(1.15, 1.38, 0.42, 8), 0x134e4a, 0, 0.22, 0));
  parts.push(part(new THREE.CylinderGeometry(0.92, 1.05, 1.55, 8), 0x0f766e, 0, 1.15, 0));
  parts.push(part(new THREE.CylinderGeometry(0.72, 0.78, 0.28, 8), 0x33e6dc, 0, 2.02, 0));
  parts.push(part(new THREE.TorusGeometry(1.18, 0.09, 6, 18), 0xffd43b, 0, 1.18, 0, Math.PI / 2, 0, 0));
  parts.push(part(new THREE.TorusGeometry(0.98, 0.07, 6, 16), 0x33e6dc, 0, 1.62, 0, Math.PI / 2, 0, 0));
  parts.push(part(new THREE.OctahedronGeometry(0.38, 0), 0xffd43b, 0, 2.38, 0));
  parts.push(part(new THREE.BoxGeometry(0.22, 0.85, 0.22), 0x33e6dc, 0.95, 1.2, 0));
  parts.push(part(new THREE.BoxGeometry(0.22, 0.85, 0.22), 0x33e6dc, -0.95, 1.2, 0));
  parts.push(part(new THREE.SphereGeometry(0.16, 8, 6), 0xffa928, 0.95, 1.68, 0));
  parts.push(part(new THREE.SphereGeometry(0.16, 8, 6), 0xffa928, -0.95, 1.68, 0));
  const geo = merged(parts);
  for (const p of parts) p.dispose();
  return geo;
}

/** Paused-deploy artifact: floating amber crystal with a cyan halo. */
export function buildDeployArtifactGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(part(new THREE.OctahedronGeometry(0.62, 0), 0xffd43b, 0, 1.15, 0));
  parts.push(part(new THREE.OctahedronGeometry(0.34, 0), 0x33e6dc, 0, 1.15, 0, 0, Math.PI / 4, 0));
  parts.push(part(new THREE.TorusGeometry(0.78, 0.07, 6, 16), 0x33e6dc, 0, 1.15, 0, Math.PI / 2, 0, 0));
  parts.push(part(new THREE.CylinderGeometry(0.18, 0.28, 0.22, 8), 0xffa928, 0, 0.18, 0));
  const geo = merged(parts);
  for (const p of parts) p.dispose();
  return geo;
}

/** Fork-bomb: ticking bomb sphere with hazard band, red detonator and fuse. */
export function buildBombBugGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(part(new THREE.SphereGeometry(1.12, 12, 10), 0x1f2937, 0, 1.05, 0));
  parts.push(part(new THREE.TorusGeometry(1.08, 0.13, 8, 20), 0xffa928, 0, 1.05, 0, Math.PI / 2, 0, 0));
  parts.push(part(new THREE.TorusGeometry(1.06, 0.08, 6, 20), 0xff4b63, 0, 1.05, 0, 0, 0, 0));
  parts.push(part(new THREE.CylinderGeometry(0.36, 0.44, 0.42, 8), 0x475569, 0, 2.12, 0));
  parts.push(part(new THREE.CylinderGeometry(0.12, 0.12, 0.55, 6), 0xd6d3d1, 0, 2.5, 0, 0, 0, 0.25));
  parts.push(part(new THREE.SphereGeometry(0.22, 8, 6), 0xff2e4c, 0.12, 2.82, 0));
  // Warning skull-like light bar facing +Z
  parts.push(part(new THREE.BoxGeometry(1.0, 0.24, 0.16), 0xff2e4c, 0, 1.2, 1.04));
  for (const sx of [-1, 1]) {
    parts.push(part(new THREE.BoxGeometry(0.36, 0.3, 0.7), 0x111827, sx * 0.75, 0.15, 0));
  }
  return merged(parts);
}