// SKYLINE DUSK: a chase-view flight game over a neon valley at dusk.
// Thread golden target rings, dodge lit towers, manage fuel and hull.
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld } from './world.js';
import { createAircraft, drawAircraft } from './aircraft.js';
import { drawScene, VIEW } from './render.js';
import { drawHud } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('startBtn');
const finalScore = document.getElementById('finalScore');

function resize() {
  const s = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h);
  canvas.style.width = `${VIEW.w * s}px`;
  canvas.style.height = `${VIEW.h * s}px`;
}
addEventListener('resize', resize);
resize();

const audio = createAudio(document.getElementById('mute'));
const world = createWorld();
const plane = createAircraft();
const game = {
  state: 'menu', t: 0, score: 0, rings: 0, streak: 0,
  best: +(localStorage.getItem('skyline_dusk_best') || 0),
  shake: 0, flash: 0, message: '', messageColor: '#ffd76a', messageT: 0,
  mission: 'MISSION: THREAD THE GOLDEN RINGS - EACH ONE REFILLS FUEL',
};
const input = createInput(canvas, () => { if (game.state !== 'play') start(); });
startBtn.onclick = start;

function say(text, color = '#ffd76a') {
  game.message = text;
  game.messageColor = color;
  game.messageT = 1.5;
}

function start() {
  world.reset();
  plane.reset();
  game.score = 0; game.rings = 0; game.streak = 0;
  game.shake = 0; game.flash = 0; game.messageT = 0;
  game.mission = 'MISSION: THREAD THE GOLDEN RINGS - EACH ONE REFILLS FUEL';
  game.state = 'play';
  overlay.classList.add('hidden');
  audio.start();
}

function gameOver(reason) {
  game.state = 'over';
  game.shake = 15;
  game.flash = 1;
  audio.crash();
  if (game.score > game.best) {
    game.best = game.score;
    localStorage.setItem('skyline_dusk_best', game.best);
  }
  setTimeout(() => {
    finalScore.textContent = `${reason}  ·  SCORE ${game.score}  ·  RINGS ${game.rings}  ·  BEST ${game.best}`;
    startBtn.textContent = 'FLY AGAIN';
    overlay.classList.remove('hidden');
  }, 950);
}

const events = {
  ring() {
    game.rings += 1;
    game.streak += 1;
    const points = 150 + game.streak * 25;
    game.score += points;
    plane.fuel = Math.min(100, plane.fuel + 13);
    plane.hull = Math.min(100, plane.hull + 3);
    say(`RING +${points}${game.streak > 1 ? `  STREAK x${game.streak}` : ''}`, '#7cffb2');
    audio.ring(game.streak);
    if (game.rings === 5) game.mission = 'MISSION: FIVE RINGS FLOWN - KEEP THE STREAK, MIND THE TOWERS';
    if (game.rings === 12) game.mission = 'MISSION: VALLEY ACE PACE - BOOST THROUGH RINGS FOR DOUBLE POINTS';
  },
  miss() {
    if (game.streak >= 3) say('STREAK LOST', '#ff9d6d');
    game.streak = 0;
    audio.miss();
  },
  hitTower() {
    if (plane.invuln > 0 || game.state !== 'play') return;
    plane.hull -= 34;
    plane.invuln = 1.4;
    game.shake = 11;
    game.flash = 0.8;
    game.streak = 0;
    say('TOWER STRIKE - HULL DAMAGED', '#ff5f6d');
    audio.scrape();
    if (plane.hull <= 0) gameOver('HULL LOST');
  },
};

function update(dt) {
  game.t += dt;
  input.poll();
  const flying = game.state === 'play';
  plane.step(dt, input, flying);
  const scroll = flying ? plane.speed * 2.35 : 300;
  world.step(dt, scroll, plane, flying ? events : { ring() {}, miss() {}, hitTower() {} });
  if (flying) {
    game.score += Math.round(dt * plane.speed * (input.boost ? 0.62 : 0.34));
    if (plane.fuel <= 0) gameOver('OUT OF FUEL');
    if (plane.y <= 27 && plane.vy < -46) {
      plane.hull -= 22;
      plane.vy = 42;
      game.shake = 8;
      say('GROUND SCRAPE', '#ff9d6d');
      audio.scrape();
      if (plane.hull <= 0) gameOver('HULL LOST');
    }
  }
  game.shake = Math.max(0, game.shake - 34 * dt);
  game.flash = Math.max(0, game.flash - 2.1 * dt);
  game.messageT = Math.max(0, game.messageT - dt);
  audio.setEngine(plane.speed, input.boost, flying);
}

function draw() {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawScene(ctx, world, plane, game.t);
  // the aircraft rides centre-frame, nudged by its own velocity
  const cx = VIEW.w / 2 + plane.vx * 0.16;
  const cy = 372 - plane.pitchVis * 20;
  if (game.state !== 'over') drawAircraft(ctx, cx, cy, plane, game.t, input.boost && game.state === 'play');
  ctx.restore();
  drawHud(ctx, plane, game);
}

// Screenshot modes render representative frames of the game's own code:
// ?shot=cover|play|menu|end
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  start();
  game.score = 4250; game.rings = 9; game.streak = 4;
  game.best = Math.max(game.best, 6180);
  plane.x = -38; plane.y = 205; plane.bank = -0.34; plane.pitchVis = 0.24;
  plane.heading = 96; plane.speed = 238; plane.fuel = 72; plane.hull = 86;
  world.rings = [
    { x: -18, y: 212, z: 330, r: 62, spin: 0.5, done: false },
    { x: 150, y: 268, z: 900, r: 62, spin: 1.4, done: false },
    { x: -120, y: 168, z: 1320, r: 62, spin: 2.2, done: false },
  ];
  world.towers = [
    { x: -252, z: 520, w: 76, h: 268, hue: 232, done: false, seed: 11 },
    { x: 286, z: 760, w: 88, h: 310, hue: 256, done: false, seed: 27 },
    { x: -330, z: 1180, w: 70, h: 220, hue: 214, done: false, seed: 43 },
  ];
  world.runwayZ = 300;
  document.getElementById('mute').style.display = 'none';
  world.dist = 5240;
  if (shot === 'cover') say('RING +250  STREAK x4', '#7cffb2');
  if (shot === 'menu') {
    game.state = 'menu';
    overlay.classList.remove('hidden');
  }
  if (shot === 'end') {
    game.state = 'over';
    finalScore.textContent = `OUT OF FUEL  ·  SCORE ${game.score}  ·  RINGS ${game.rings}  ·  BEST ${game.best}`;
    startBtn.textContent = 'FLY AGAIN';
    overlay.classList.remove('hidden');
  }
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  draw();
}
requestAnimationFrame(frame);
