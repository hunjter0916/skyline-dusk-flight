// Chase-view renderer: dusk sky and sun, parallax ridges, perspective valley
// floor with a runway strip, lit towers, golden target rings and clouds.
import { ridgeHeight } from './world.js';

export const VIEW = { w: 960, h: 540, horizon: 252, focal: 620 };

export function project(plane, x, y, z) {
  const scale = VIEW.focal / Math.max(24, z + 120);
  return {
    x: VIEW.w / 2 + (x - plane.x) * scale,
    y: VIEW.horizon - (y - plane.y) * scale + plane.pitchVis * 26,
    scale,
  };
}

export function drawScene(ctx, world, plane, t) {
  const { w, h, horizon } = VIEW;
  const horizonY = horizon + plane.pitchVis * 26;
  ctx.save();
  ctx.translate(w / 2, horizonY);
  ctx.rotate(-plane.bank * 0.34);
  ctx.translate(-w / 2, -horizonY);
  drawSky(ctx, world, t, horizonY);
  drawRidges(ctx, world, plane, horizonY);
  drawValleyFloor(ctx, world, plane, horizonY);
  drawRunway(ctx, world, plane);
  const sorted = [
    ...world.towers.map((o) => ({ kind: 'tower', z: o.z, o })),
    ...world.rings.map((o) => ({ kind: 'ring', z: o.z, o })),
    ...world.clouds.map((o) => ({ kind: 'cloud', z: o.z, o })),
  ].sort((a, b) => b.z - a.z);
  for (const item of sorted) {
    if (item.kind === 'tower') drawTower(ctx, plane, item.o);
    else if (item.kind === 'ring') drawRing(ctx, plane, item.o, t);
    else drawCloud(ctx, plane, item.o);
  }
  ctx.restore();
  drawVignette(ctx);
}

function drawSky(ctx, world, t, horizonY) {
  const { w, h } = VIEW;
  const sky = ctx.createLinearGradient(0, -160, 0, horizonY + 30);
  sky.addColorStop(0, '#081238');
  sky.addColorStop(0.45, '#17306e');
  sky.addColorStop(0.78, '#7a3d7d');
  sky.addColorStop(1, '#e2703a');
  ctx.fillStyle = sky;
  ctx.fillRect(-260, -260, w + 520, horizonY + 290);
  for (const s of world.stars) {
    ctx.globalAlpha = 0.3 + 0.65 * Math.abs(Math.sin(t * 1.7 + s.tw));
    ctx.fillStyle = '#dbeaff';
    ctx.fillRect(s.x * w, s.y * horizonY, s.s, s.s);
  }
  ctx.globalAlpha = 1;
  const sunX = w * 0.84, sunY = horizonY - 34;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 230);
  glow.addColorStop(0, 'rgba(255,220,140,0.95)');
  glow.addColorStop(0.32, 'rgba(255,150,80,0.5)');
  glow.addColorStop(1, 'rgba(255,120,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(sunX, sunY, 230, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffe2a0';
  ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(226,112,58,0.55)';
  for (let i = 0; i < 4; i++) ctx.fillRect(sunX - 48, sunY + 8 + i * 11, 96, 4);
}

function drawRidges(ctx, world, plane, horizonY) {
  const { w, h } = VIEW;
  const layers = [
    { par: 0.16, base: horizonY + 6, amp: 1.0, color: 'rgba(34,52,116,0.9)' },
    { par: 0.34, base: horizonY + 34, amp: 0.82, color: 'rgba(22,36,88,0.96)' },
  ];
  for (const layer of layers) {
    const off = (world.dist * layer.par) % 120;
    const shift = Math.round(world.dist * layer.par / 120);
    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(-260, h + 160);
    for (let x = -260; x <= w + 260; x += 60) {
      const seed = Math.round((x + off) / 60) + shift * 2;
      const peak = layer.base - ridgeHeight(seed) * layer.amp;
      ctx.lineTo(x - off, peak);
      ctx.lineTo(x - off + 30, peak + 26 * layer.amp);
    }
    ctx.lineTo(w + 260, h + 160);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,170,110,0.35)';
    ctx.lineWidth = 1.4; ctx.stroke();
  }
  // snow-lit crest hints on the near ridge
  ctx.fillStyle = 'rgba(230,242,255,0.5)';
  const off = (world.dist * 0.34) % 120;
  const shift = Math.round(world.dist * 0.34 / 120);
  for (let x = -200; x <= w + 200; x += 120) {
    const seed = Math.round((x + off) / 60) + shift * 2;
    const peak = horizonY + 34 - ridgeHeight(seed) * 0.82;
    ctx.beginPath();
    ctx.moveTo(x - off - 11, peak + 13); ctx.lineTo(x - off, peak); ctx.lineTo(x - off + 11, peak + 13);
    ctx.closePath(); ctx.fill();
  }
}

function drawValleyFloor(ctx, world, plane, horizonY) {
  const { w, h } = VIEW;
  const floor = ctx.createLinearGradient(0, horizonY, 0, h + 160);
  floor.addColorStop(0, '#2a2a5e');
  floor.addColorStop(0.4, '#1a2450');
  floor.addColorStop(1, '#0c1434');
  ctx.fillStyle = floor;
  ctx.fillRect(-260, horizonY, w + 520, h - horizonY + 260);
  // perspective grid: longitudinal rails and cross ties rushing below
  ctx.strokeStyle = 'rgba(110,180,255,0.28)';
  ctx.lineWidth = 1.6;
  for (let lane = -5; lane <= 5; lane++) {
    const near = project(plane, lane * 130, 0, 0);
    const far = project(plane, lane * 130, 0, 1700);
    ctx.beginPath(); ctx.moveTo(near.x, h + 40); ctx.lineTo(far.x, far.y); ctx.stroke();
  }
  const tieGap = 150;
  const phase = world.dist % tieGap;
  for (let z = tieGap - phase; z < 1700; z += tieGap) {
    const left = project(plane, -650, 0, z);
    const right = project(plane, 650, 0, z);
    ctx.globalAlpha = Math.max(0.05, 0.5 - z / 3400);
    ctx.beginPath(); ctx.moveTo(left.x, left.y); ctx.lineTo(right.x, right.y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // river of light down the valley centre
  ctx.strokeStyle = 'rgba(95,210,255,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let z = 0; z <= 1700; z += 90) {
    const bend = Math.sin((world.dist + z) / 620) * 120;
    const p = project(plane, bend, 0, z);
    if (z === 0) ctx.moveTo(p.x, h + 30); else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
}

function drawRunway(ctx, world, plane) {
  const z0 = world.runwayZ, z1 = world.runwayZ + 620;
  if (z1 < 0 || z0 > 1900) return;
  const corners = [
    project(plane, -72, 0, Math.max(0, z0)), project(plane, 72, 0, Math.max(0, z0)),
    project(plane, 72, 0, z1), project(plane, -72, 0, z1),
  ];
  ctx.fillStyle = 'rgba(16,20,44,0.96)';
  ctx.beginPath();
  corners.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,176,0.9)';
  ctx.lineWidth = 2.4; ctx.stroke();
  // threshold bars and centreline dashes
  ctx.fillStyle = '#ffe9b0';
  for (let i = -3; i <= 3; i++) {
    const a = project(plane, i * 18, 0, Math.max(0, z0) + 26);
    const b = project(plane, i * 18, 0, Math.max(0, z0) + 86);
    ctx.lineWidth = Math.max(1.4, a.scale * 5);
    ctx.strokeStyle = '#ffe9b0';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (let z = z0 + 130; z < z1 - 40; z += 92) {
    if (z < 0) continue;
    const a = project(plane, 0, 0, z), b = project(plane, 0, 0, z + 46);
    ctx.lineWidth = Math.max(1.2, a.scale * 4);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // green edge lights
  ctx.fillStyle = '#7cffb2'; ctx.shadowColor = '#7cffb2'; ctx.shadowBlur = 9;
  for (let z = Math.max(0, z0); z < z1; z += 78) {
    for (const side of [-78, 78]) {
      const p = project(plane, side, 0, z);
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.4, p.scale * 3.4), 0, 7); ctx.fill();
    }
  }
  ctx.shadowBlur = 0;
}

function drawTower(ctx, plane, tower) {
  if (tower.z < -40) return;
  const base = project(plane, tower.x, 0, tower.z);
  const top = project(plane, tower.x, tower.h, tower.z);
  const halfW = tower.w / 2 * base.scale;
  const depth = halfW * 0.42;
  const x0 = base.x - halfW, x1 = base.x + halfW;
  // side face
  ctx.fillStyle = `hsl(${tower.hue},52%,13%)`;
  ctx.beginPath();
  ctx.moveTo(x1, base.y); ctx.lineTo(x1 + depth, base.y - depth * 0.5);
  ctx.lineTo(x1 + depth, top.y - depth * 0.5); ctx.lineTo(x1, top.y);
  ctx.closePath(); ctx.fill();
  // front face
  const face = ctx.createLinearGradient(x0, 0, x1, 0);
  face.addColorStop(0, `hsl(${tower.hue},55%,17%)`);
  face.addColorStop(0.5, `hsl(${tower.hue},62%,31%)`);
  face.addColorStop(1, `hsl(${tower.hue},55%,15%)`);
  ctx.fillStyle = face;
  ctx.fillRect(x0, top.y, halfW * 2, base.y - top.y);
  ctx.strokeStyle = `hsla(${tower.hue},92%,74%,0.85)`;
  ctx.lineWidth = Math.max(1, base.scale * 2);
  ctx.strokeRect(x0, top.y, halfW * 2, base.y - top.y);
  // lit windows
  const cols = 4, rows = Math.max(3, Math.floor(tower.h / 34));
  ctx.fillStyle = 'rgba(255,222,150,0.9)';
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const seed = Math.sin(tower.seed * 7.1 + c * 17.3 + r * 29.7) * 10000;
      if (seed - Math.floor(seed) < 0.42) continue;
      const wx = x0 + (c + 0.22) * (halfW * 2 / cols);
      const wy = top.y + (r + 0.25) * ((base.y - top.y) / rows);
      ctx.fillRect(wx, wy, Math.max(1.4, halfW * 0.2), Math.max(1.8, (base.y - top.y) / rows * 0.42));
    }
  }
  // rooftop beacon
  ctx.fillStyle = '#ff5f6d'; ctx.shadowColor = '#ff5f6d'; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(base.x, top.y - 3, Math.max(1.8, base.scale * 4.4), 0, 7); ctx.fill();
  ctx.shadowBlur = 0;
}

function drawRing(ctx, plane, ring, t) {
  if (ring.z < -30) return;
  const p = project(plane, ring.x, ring.y, ring.z);
  const r = ring.r * p.scale;
  if (r < 3) return;
  const pulse = 1 + Math.sin(t * 4 + ring.spin) * 0.03;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.shadowColor = '#ffb52e'; ctx.shadowBlur = Math.min(26, r * 0.32);
  ctx.strokeStyle = ring.done ? 'rgba(255,215,106,0.3)' : '#ffd76a';
  ctx.lineWidth = Math.max(2, r * 0.085);
  for (let i = 0; i < 4; i++) {
    const a0 = ring.spin + i * Math.PI / 2 + 0.22;
    ctx.beginPath(); ctx.arc(0, 0, r * pulse, a0, a0 + Math.PI / 2 - 0.44); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,240,200,0.85)';
  ctx.lineWidth = Math.max(1, r * 0.028);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.82 * pulse, 0, 7); ctx.stroke();
  // guide chevrons pointing through the ring
  ctx.fillStyle = 'rgba(255,215,106,0.9)';
  const cs = Math.max(3, r * 0.13);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * r * 0.34, -cs); ctx.lineTo(s * r * 0.34 + cs * 0.9, 0); ctx.lineTo(s * r * 0.34, cs);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawCloud(ctx, plane, cloud) {
  if (cloud.z < 40) return;
  const p = project(plane, cloud.x, cloud.y, cloud.z);
  const s = cloud.s * p.scale * 46;
  ctx.fillStyle = 'rgba(222,236,255,0.17)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, s, s * 0.26, 0, 0, 7);
  ctx.ellipse(p.x + s * 0.55, p.y + s * 0.09, s * 0.62, s * 0.2, 0, 0, 7);
  ctx.ellipse(p.x - s * 0.58, p.y + s * 0.1, s * 0.55, s * 0.18, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,190,150,0.14)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + s * 0.16, s * 0.9, s * 0.13, 0, 0, 7); ctx.fill();
}

function drawVignette(ctx) {
  const { w, h } = VIEW;
  const v = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(2,4,16,0.42)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}
