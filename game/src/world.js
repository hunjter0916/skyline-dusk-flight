// The valley world: target rings to thread, lit towers to avoid, a runway
// strip that passes below, and the ridge line on both sides.
export const WORLD = { valleyHalf: 340, ceiling: 330, floor: 26 };

const rand = (a, b) => a + Math.random() * (b - a);

export function createWorld() {
  const world = { rings: [], towers: [], clouds: [], stars: [], dist: 0, ringT: 0, towerT: 0, runwayZ: 900 };
  for (let i = 0; i < 150; i++) world.stars.push({ x: Math.random(), y: Math.random() * 0.62, s: rand(0.6, 2.1), tw: rand(0, 6) });
  for (let i = 0; i < 16; i++) world.clouds.push({ x: rand(-520, 520), y: rand(210, 360), z: rand(140, 1500), s: rand(0.7, 1.8) });
  world.reset = () => {
    world.rings = []; world.towers = []; world.dist = 0;
    world.ringT = 0.4; world.towerT = 1.1; world.runwayZ = 900;
    for (let i = 0; i < 5; i++) spawnRing(world, 420 + i * 330);
    for (let i = 0; i < 7; i++) spawnTower(world, 380 + i * 260);
  };
  world.step = (dt, speed, plane, events) => {
    const dz = speed * dt;
    world.dist += dz;
    world.runwayZ -= dz;
    if (world.runwayZ < -700) world.runwayZ = rand(1500, 2300);
    for (const c of world.clouds) {
      c.z -= dz * 0.92;
      if (c.z < 30) { c.z = rand(1300, 1700); c.x = rand(-560, 560); c.y = rand(210, 370); }
    }
    world.ringT -= dt;
    if (world.ringT <= 0) { spawnRing(world, rand(1500, 1750)); world.ringT = rand(2.6, 3.8); }
    world.towerT -= dt;
    if (world.towerT <= 0) { spawnTower(world, rand(1500, 1800)); world.towerT = rand(1.5, 2.6); }
    for (const ring of world.rings) {
      const before = ring.z;
      ring.z -= dz;
      ring.spin += dt * 1.7;
      if (!ring.done && before > 0 && ring.z <= 0) {
        ring.done = true;
        const dx = plane.x - ring.x, dy = plane.y - ring.y;
        if (Math.hypot(dx, dy) < ring.r) events.ring(ring);
        else events.miss(ring);
      }
    }
    world.rings = world.rings.filter((r) => r.z > -90);
    for (const tower of world.towers) {
      tower.z -= dz;
      if (!tower.done && tower.z < 26 && tower.z > -26) {
        if (Math.abs(plane.x - tower.x) < tower.w / 2 + 17 && plane.y < tower.h + 12) {
          tower.done = true;
          events.hitTower(tower);
        }
      }
    }
    world.towers = world.towers.filter((t) => t.z > -120);
  };
  world.reset();
  return world;
}

function spawnRing(world, z) {
  world.rings.push({ x: rand(-210, 210), y: rand(95, 285), z, r: 62, spin: rand(0, 6), done: false });
}

function spawnTower(world, z) {
  const side = Math.random() < 0.5 ? -1 : 1;
  world.towers.push({
    x: side * rand(90, 320), z, w: rand(52, 92), h: rand(120, 300),
    hue: rand(205, 268), done: false, seed: rand(0, 100),
  });
}

// Deterministic ridge height so the mountains hold their shape as they pass.
export function ridgeHeight(seed) {
  const v = Math.sin(seed * 12.9898) * 43758.5453;
  return 46 + (v - Math.floor(v)) * 118;
}
