// Flight model and the chase-view aircraft: swept wings, twin engines with
// afterburner glow, tail fin, canopy and wingtip lights, banking into turns.
import { WORLD } from './world.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createAircraft() {
  const plane = {
    x: 0, y: 185, vx: 0, vy: 0, bank: 0, pitchVis: 0,
    heading: 90, speed: 185, fuel: 100, hull: 100, invuln: 0,
  };
  plane.reset = () => {
    plane.x = 0; plane.y = 185; plane.vx = 0; plane.vy = 0;
    plane.bank = 0; plane.pitchVis = 0; plane.heading = 90;
    plane.speed = 185; plane.fuel = 100; plane.hull = 100; plane.invuln = 0;
  };
  plane.step = (dt, input, flying) => {
    const targetBank = flying ? input.bank * 0.85 : Math.sin(performance.now() / 1400) * 0.14;
    plane.bank += (targetBank - plane.bank) * Math.min(1, dt * 5.2);
    const targetPitch = flying ? input.pitch : 0;
    plane.pitchVis += (targetPitch - plane.pitchVis) * Math.min(1, dt * 4.4);
    if (!flying) { plane.y = 185 + Math.sin(performance.now() / 900) * 9; return; }
    plane.vx += plane.bank * 330 * dt;
    plane.vx *= Math.pow(0.12, dt);
    plane.x = clamp(plane.x + plane.vx * dt, -WORLD.valleyHalf, WORLD.valleyHalf);
    if (Math.abs(plane.x) >= WORLD.valleyHalf) plane.vx *= 0.4;
    plane.vy += (input.pitch * 128 - plane.vy) * Math.min(1, dt * 3.4);
    plane.y = clamp(plane.y + plane.vy * dt, WORLD.floor, WORLD.ceiling);
    plane.heading = (plane.heading + plane.bank * 26 * dt + 360) % 360;
    const cruise = 185 + (input.boost ? 105 : 0) - (input.brake ? 72 : 0) - plane.pitchVis * 16;
    plane.speed += (clamp(cruise, 96, 320) - plane.speed) * Math.min(1, dt * 1.5);
    plane.fuel = Math.max(0, plane.fuel - dt * (input.boost ? 2.5 : 1.35));
    plane.invuln = Math.max(0, plane.invuln - dt);
  };
  return plane;
}

export function drawAircraft(ctx, cx, cy, plane, t, boost) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.62);
  const squash = 1 - Math.abs(plane.pitchVis) * 0.1;
  ctx.scale(1, squash);
  if (plane.invuln > 0 && Math.floor(t * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  // contrails from the wingtips
  ctx.strokeStyle = 'rgba(200,230,255,0.4)';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 118, 16);
    ctx.quadraticCurveTo(s * 132, 52, s * 108, 96);
    ctx.stroke();
  }
  // swept main wings
  const wing = ctx.createLinearGradient(-130, 0, 130, 0);
  wing.addColorStop(0, '#274fae'); wing.addColorStop(0.5, '#7fb2ff'); wing.addColorStop(1, '#274fae');
  ctx.fillStyle = wing;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 12, -8); ctx.lineTo(s * 126, 26); ctx.lineTo(s * 122, 38);
    ctx.lineTo(s * 30, 22); ctx.lineTo(s * 10, 26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(190,220,255,0.75)'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  // tailplanes
  ctx.fillStyle = '#3563c8';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 8, 30); ctx.lineTo(s * 56, 48); ctx.lineTo(s * 52, 56); ctx.lineTo(s * 10, 46);
    ctx.closePath(); ctx.fill();
  }
  // twin engine nacelles with afterburner glow
  for (const s of [-1, 1]) {
    const ex = s * 34;
    const glow = ctx.createRadialGradient(ex, 34, 2, ex, 34, boost ? 46 : 30);
    glow.addColorStop(0, 'rgba(255,244,200,0.98)');
    glow.addColorStop(0.35, boost ? 'rgba(255,150,60,0.85)' : 'rgba(120,190,255,0.7)');
    glow.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(ex, 36, boost ? 46 : 30, 0, 7); ctx.fill();
    ctx.fillStyle = '#1b2c58';
    ctx.beginPath(); ctx.ellipse(ex, 22, 13, 19, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#0a1226';
    ctx.beginPath(); ctx.ellipse(ex, 32, 9.5, 10, 0, 0, 7); ctx.fill();
    ctx.fillStyle = boost ? '#ffd76a' : '#8fd0ff';
    ctx.beginPath(); ctx.ellipse(ex, 33, 5.6, 6.2, 0, 0, 7); ctx.fill();
  }
  // fuselage seen from behind and slightly above
  const body = ctx.createLinearGradient(-30, 0, 30, 0);
  body.addColorStop(0, '#4d7fd6'); body.addColorStop(0.42, '#ffffff');
  body.addColorStop(0.58, '#dbeaff'); body.addColorStop(1, '#3c68bd');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -62);
  ctx.quadraticCurveTo(23, -38, 24, 2);
  ctx.quadraticCurveTo(23, 34, 13, 46);
  ctx.lineTo(-13, 46);
  ctx.quadraticCurveTo(-23, 34, -24, 2);
  ctx.quadraticCurveTo(-23, -38, 0, -62);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(28,64,140,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
  // cheatline and canopy
  ctx.fillStyle = '#ff5f6d';
  ctx.fillRect(-23, 12, 46, 5);
  const canopy = ctx.createLinearGradient(0, -52, 0, -14);
  canopy.addColorStop(0, '#d8f6ff'); canopy.addColorStop(1, '#1663b8');
  ctx.fillStyle = canopy;
  ctx.beginPath(); ctx.ellipse(0, -34, 11.5, 19, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-4, -42, 4, 9, -0.25, 0, 7); ctx.fill();
  // vertical tail fin with sun emblem
  ctx.fillStyle = '#ffb52e';
  ctx.beginPath();
  ctx.moveTo(-3, 18); ctx.lineTo(0, -16); ctx.lineTo(4, 18); ctx.lineTo(9, 42); ctx.lineTo(-9, 42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e2703a';
  ctx.beginPath(); ctx.arc(0, 22, 5.4, 0, 7); ctx.fill();
  // wingtip navigation lights: red left, green right, white strobe
  const strobe = Math.floor(t * 1.6) % 2 === 0;
  for (const [x, color] of [[-124, '#ff5f6d'], [124, '#7cffb2']]) {
    ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(x, 31, 4.4, 0, 7); ctx.fill();
  }
  if (strobe) {
    ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(0, 47, 3.6, 0, 7); ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.restore();
}
