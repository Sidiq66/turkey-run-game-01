// The scrolling farm: obstacles, pickups, leaves and the chase.
// Everything is data + update logic; render.js draws it.
import { pick, range } from './rng.js';

export const GROUND_Y = 452;
export const ESCAPE_DISTANCE = 1500; // metres to the forest = escaped

// Obstacle catalogue. Each type has a jump/slide answer and a hitbox.
export const OBSTACLES = {
  fence: { w: 26, h: 64, answer: 'jump', score: 10 },
  hay: { w: 58, h: 52, answer: 'jump', score: 10 },
  oven: { w: 66, h: 92, answer: 'jump', score: 25 },
  knife: { w: 30, h: 118, answer: 'slide', score: 25, swing: true },
  puddle: { w: 84, h: 14, answer: 'jump', score: 10 },
  scarecrow: { w: 40, h: 96, answer: 'jump', score: 15 },
};

const SPAWN_TABLE = [
  'fence', 'fence', 'hay', 'hay', 'puddle',
  'scarecrow', 'oven', 'knife', 'knife',
];

export function createWorld(rng) {
  return {
    rng,
    distance: 0, // metres run
    speed: 6.2, // px per frame at 60fps, ramps up
    spawnIn: 420, // px until next spawn
    obstacles: [],
    pickups: [],
    leaves: [],
    clouds: [],
    trees: [],
    leafTimer: 0,
    cloudTimer: 0,
    treeTimer: 0,
    elapsed: 0,
  };
}

function spawnObstacle(world) {
  const type = pick(world.rng, SPAWN_TABLE);
  const def = OBSTACLES[type];
  const ob = {
    type,
    x: 980,
    y: GROUND_Y - def.h,
    w: def.w,
    h: def.h,
    passed: false,
    // swinging knives hang from a branch and sway
    phase: world.rng() * Math.PI * 2,
    swingAmp: type === 'knife' ? range(world.rng, 0.35, 0.6) : 0,
  };
  world.obstacles.push(ob);
  // a corn trail sometimes floats just past an obstacle as a reward
  if (world.rng() < 0.45) {
    const n = 2 + Math.floor(world.rng() * 3);
    for (let i = 0; i < n; i++) {
      world.pickups.push({
        kind: 'corn',
        x: 1010 + i * 34,
        y: GROUND_Y - 96 - (type === 'oven' ? 60 : 0),
        taken: false,
      });
    }
  }
  // rare golden feather high up — worth a jump
  if (world.rng() < 0.08) {
    world.pickups.push({
      kind: 'feather',
      x: 1060,
      y: GROUND_Y - 190,
      taken: false,
    });
  }
}

export function updateWorld(world, dt, running) {
  world.elapsed += dt;
  const w = world;

  // ambient life: drifting leaves, clouds, trees
  // Timers are in frames (dt ~= 1 per frame at 60fps): a leaf every
  // ~0.3-0.7s, a cloud every ~3-6s, a tree every ~1.2-2.8s.
  w.leafTimer -= dt;
  if (w.leafTimer <= 0) {
    w.leafTimer = 15 + w.rng() * 30;
    w.leaves.push({
      x: 960 + w.rng() * 60, y: -10 - w.rng() * 60,
      vx: 0.6 + w.rng() * 0.8, vy: 0.8 + w.rng() * 1.1,
      rot: w.rng() * Math.PI * 2, vr: (w.rng() - 0.5) * 0.06,
      color: pick(w.rng, ['#d2691e', '#c0392b', '#e67e22', '#f39c12']),
      size: 5 + w.rng() * 6,
    });
  }
  w.cloudTimer -= dt;
  if (w.cloudTimer <= 0) {
    w.cloudTimer = 150 + w.rng() * 180;
    w.clouds.push({ x: 980, y: 30 + w.rng() * 90, s: 0.6 + w.rng() * 0.9, v: 0.25 });
  }
  w.treeTimer -= dt;
  if (w.treeTimer <= 0) {
    w.treeTimer = 70 + w.rng() * 100;
    w.trees.push({ x: 980, kind: Math.floor(w.rng() * 3), s: 0.8 + w.rng() * 0.5 });
  }

  for (const l of w.leaves) {
    l.x -= l.vx + w.speed * 0.35;
    l.y += l.vy;
    l.rot += l.vr;
  }
  w.leaves = w.leaves.filter((l) => l.x > -20 && l.y < 560);
  for (const c of w.clouds) c.x -= c.v + w.speed * 0.08;
  w.clouds = w.clouds.filter((c) => c.x > -160);
  for (const t of w.trees) t.x -= w.speed * 0.55;
  w.trees = w.trees.filter((t) => t.x > -120);

  if (!running) return;

  // difficulty: speed ramps with distance, spawn gap shrinks
  const target = Math.min(13.5, 6.2 + world.distance * 0.0045);
  world.speed += (target - world.speed) * 0.002 * dt;
  world.distance += (world.speed * dt * 0.055);

  world.spawnIn -= world.speed * dt;
  if (world.spawnIn <= 0) {
    spawnObstacle(world);
    const gap = Math.max(210, 470 - world.distance * 0.12);
    world.spawnIn = gap + world.rng() * 160;
  }

  for (const ob of world.obstacles) {
    ob.x -= world.speed * dt;
    if (ob.swingAmp) ob.phase += 0.045 * dt;
  }
  world.obstacles = world.obstacles.filter((o) => o.x + o.w > -40);
  for (const p of world.pickups) p.x -= world.speed * dt;
  world.pickups = world.pickups.filter((p) => p.x > -30 && !p.taken);
}

// AABB test between the turkey and an obstacle, with a forgiving shrink so
// near-misses feel fair. Knives swing: their hitbox leans with the swing.
export function obstacleHit(ob, tx, ty, tw, th) {
  let ox = ob.x;
  let oy = ob.y;
  let ow = ob.w;
  let oh = ob.h;
  if (ob.type === 'knife') {
    // The blade hangs with its tip 48px above the ground: a standing turkey
    // (62 tall) is clipped, a sliding turkey (34 tall) passes underneath.
    const lean = Math.sin(ob.phase) * 26;
    ox += lean;
    oy = GROUND_Y - 118;
    oh = 70;
  }
  const shrink = 7;
  return (
    tx + shrink < ox + ow - 2 &&
    tx + tw - shrink > ox + 2 &&
    ty + shrink < oy + oh - 2 &&
    ty + th - shrink > oy + 2
  );
}
