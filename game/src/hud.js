// Lit instrument panel: artificial horizon, speed and altitude tapes, heading
// compass, fuel and hull gauges, plus score, streak and mission readouts.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function drawHud(ctx, plane, game) {
  drawTopBar(ctx, plane, game);
  drawPanel(ctx, plane, game);
  if (game.messageT > 0) drawMessage(ctx, game);
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255,120,90,${game.flash * 0.34})`;
    ctx.fillRect(0, 0, 960, 540);
  }
}

function pill(ctx, x, label, value, accent = '#ffd76a') {
  ctx.fillStyle = 'rgba(8,16,42,0.78)';
  ctx.strokeStyle = 'rgba(130,190,255,0.45)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, 14, 132, 40, 20);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#9fc4ff';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 16, 39);
  ctx.fillStyle = accent;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(value, x + 118, 40);
}

function drawTopBar(ctx, plane, game) {
  pill(ctx, 18, 'SCORE', String(game.score));
  pill(ctx, 162, 'RINGS', `${game.rings}  x${Math.max(1, game.streak)}`, '#7cffb2');
  pill(ctx, 646, 'ALT', `${Math.round(plane.y * 9)}ft`);
  pill(ctx, 790, 'BEST', String(game.best));
  // heading compass ribbon across the top centre
  const cx = 480, cy = 34;
  ctx.fillStyle = 'rgba(8,16,42,0.78)';
  ctx.strokeStyle = 'rgba(130,190,255,0.45)';
  roundRect(ctx, cx - 118, 14, 236, 40, 20);
  ctx.fill(); ctx.stroke();
  ctx.save();
  ctx.beginPath(); roundRect(ctx, cx - 112, 16, 224, 36, 18); ctx.clip();
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const heading = ((Math.round(plane.heading / 15) * 15 + d) % 360 + 360) % 360;
    const x = cx + (d - (plane.heading % 15)) * 1.85;
    const label = heading === 0 ? 'N' : heading === 90 ? 'E' : heading === 180 ? 'S' : heading === 270 ? 'W' : String(Math.round(heading / 10)).padStart(2, '0');
    ctx.fillStyle = 'NSEW'.includes(label) ? '#ffd76a' : '#cfe2ff';
    ctx.fillText(label, x, cy + 5);
    ctx.fillRect(x - 0.8, cy + 10, 1.6, 6);
  }
  ctx.restore();
  ctx.fillStyle = '#ff5f6d';
  ctx.beginPath();
  ctx.moveTo(cx - 6, 16); ctx.lineTo(cx + 6, 16); ctx.lineTo(cx, 25);
  ctx.closePath(); ctx.fill();
}

function drawPanel(ctx, plane, game) {
  const y0 = 540 - 104;
  const panel = ctx.createLinearGradient(0, y0, 0, 540);
  panel.addColorStop(0, 'rgba(10,18,46,0.88)');
  panel.addColorStop(1, 'rgba(5,9,28,0.96)');
  ctx.fillStyle = panel;
  ctx.fillRect(0, y0, 960, 104);
  ctx.fillStyle = 'rgba(130,190,255,0.55)';
  ctx.fillRect(0, y0, 960, 2);
  drawTape(ctx, 92, y0 + 46, 'SPD', plane.speed, 'kt', 24);
  drawHorizon(ctx, 480, y0 + 46, plane);
  drawTape(ctx, 868, y0 + 46, 'ALT', plane.y * 9, 'ft', 260);
  drawGauge(ctx, 252, y0 + 46, 'FUEL', plane.fuel, plane.fuel < 24 ? '#ff5f6d' : '#7cffb2');
  drawGauge(ctx, 708, y0 + 46, 'HULL', plane.hull, plane.hull < 34 ? '#ff5f6d' : '#8fd0ff');
  // mission line
  ctx.fillStyle = '#9fc4ff';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.mission, 480, y0 + 98);
}

function drawHorizon(ctx, cx, cy, plane) {
  const r = 42;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.bank * 0.85);
  const pitchPx = clamp(plane.pitchVis, -1, 1) * 20;
  ctx.fillStyle = '#2d6fd6';
  ctx.fillRect(-r - 8, -r - 8, (r + 8) * 2, r + 8 + pitchPx);
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(-r - 8, pitchPx, (r + 8) * 2, r + 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-r - 8, pitchPx - 1.4, (r + 8) * 2, 2.8);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.6;
  for (const off of [-24, -12, 12, 24]) {
    ctx.beginPath();
    ctx.moveTo(-16, pitchPx + off); ctx.lineTo(16, pitchPx + off);
    ctx.stroke();
  }
  ctx.restore();
  // fixed aircraft symbol
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 30, cy); ctx.lineTo(cx - 10, cy); ctx.lineTo(cx - 10, cy + 7);
  ctx.moveTo(cx + 30, cy); ctx.lineTo(cx + 10, cy); ctx.lineTo(cx + 10, cy + 7);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(160,205,255,0.8)';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
  ctx.fillStyle = '#9fc4ff';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
}

function drawTape(ctx, cx, cy, label, value, unit, step) {
  ctx.fillStyle = 'rgba(6,12,34,0.9)';
  ctx.strokeStyle = 'rgba(130,190,255,0.5)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, cx - 46, cy - 42, 92, 80, 10);
  ctx.fill(); ctx.stroke();
  ctx.save();
  ctx.beginPath(); roundRect(ctx, cx - 44, cy - 40, 88, 76, 9); ctx.clip();
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const base = Math.round(value / step) * step;
  for (let k = -2; k <= 2; k++) {
    const v = base + k * step;
    const y = cy - (v - value) / step * 21;
    ctx.fillStyle = k === 0 ? '#ffd76a' : '#8fb6e8';
    ctx.fillText(String(Math.max(0, Math.round(v))), cx, y + 5);
    ctx.fillRect(cx - 40, y - 0.8, 12, 1.6);
    ctx.fillRect(cx + 28, y - 0.8, 12, 1.6);
  }
  ctx.restore();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.moveTo(cx - 46, cy - 7); ctx.lineTo(cx - 34, cy); ctx.lineTo(cx - 46, cy + 7);
  ctx.moveTo(cx + 46, cy - 7); ctx.lineTo(cx + 34, cy); ctx.lineTo(cx + 46, cy + 7);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fc4ff';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${label} ${unit}`, cx, cy + 52);
}

function drawGauge(ctx, cx, cy, label, pct, color) {
  const r = 38;
  ctx.strokeStyle = 'rgba(130,190,255,0.28)';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 2.22); ctx.stroke();
  ctx.strokeStyle = color;
  ctx.shadowColor = color; ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * clamp(pct, 0, 100) / 100));
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(pct)), cx, cy + 7);
  ctx.fillStyle = '#9fc4ff';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillText(label, cx, cy + r + 14);
}

function drawMessage(ctx, game) {
  ctx.save();
  ctx.globalAlpha = clamp(game.messageT, 0, 1);
  ctx.fillStyle = game.messageColor;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 12;
  ctx.fillText(game.message, 480, 118);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
