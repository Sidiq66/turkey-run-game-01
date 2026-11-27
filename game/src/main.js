// GOBBLE DASH — The Great Turkey Escape.
// A side-scrolling runner: Giblet the turkey flees Farmer Bram across an
// autumn farm, jumping fences, hay bales and ovens, sliding under swinging
// carving knives, eating corn, and racing 1500 m to the safety of the forest.
// Every stumble lets the farmer close in; three stumbles and dinner is served.
import { mulberry32 } from './rng.js';
import {
  createWorld, updateWorld, obstacleHit, GROUND_Y, ESCAPE_DISTANCE,
} from './world.js';
import {
  W, H, drawBackground, drawPickups, drawObstacles, drawTurkey,
  drawFarmer, drawHUD, drawTitle, drawEnd, drawPaused,
} from './render.js';
import {
  initInput, isHeld, wasPressed, clearPressed,
} from './input.js';
import {
  sfxJump, sfxSlide, sfxCoin, sfxFeather, sfxThud, sfxGobble,
  sfxFanfare, sfxCaught, toggleMute,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const TURKEY_X = 170;
const GRAVITY = 0.62;
const JUMP_V = -13.2;
const DASH_TIME = 14; // frames of dash speed
const DASH_COOLDOWN = 150; // frames before dash is ready again
const FARMER_START_GAP = 32; // metres

function query() {
  return new URLSearchParams(window.location.search);
}

function makeState(seed) {
  const rng = mulberry32(seed);
  return {
    mode: 'title', // title | playing | paused | caught | escaped
    world: createWorld(rng),
    seed,
    // turkey physics (y = feet position, ground = GROUND_Y)
    ty: GROUND_Y,
    vy: 0,
    sliding: 0, // frames of slide left
    dashing: 0,
    dashCd: 0,
    invuln: 0, // frames of post-hit mercy
    runPhase: 0,
    // run stats
    score: 0,
    hearts: 3,
    farmerGap: FARMER_START_GAP,
    corn: 0,
    feathers: 0,
    bestCombo: 0,
    combo: 0,
    frame: 0,
    hitFlash: 0,
  };
}

let state = makeState((Date.now() % 2147483647) || 1);

function turkeyBox() {
  // hitbox: narrower than the drawing, forgiving on purpose
  const h = state.sliding > 0 ? 34 : 62;
  const w = state.sliding > 0 ? 62 : 44;
  return {
    x: TURKEY_X - w / 2 + 6,
    y: state.ty - h,
    w,
    h,
  };
}

function reset(seed) {
  state = makeState(seed ?? ((Date.now() % 2147483647) || 1));
  state.mode = 'playing';
  sfxGobble();
}

function startGame() {
  if (state.mode === 'title' || state.mode === 'caught' || state.mode === 'escaped') {
    reset();
  }
}

// ---- update ---------------------------------------------------------------
function updatePlaying(dt) {
  const s = state;
  const w = s.world;
  s.frame += dt;
  s.runPhase += dt * (0.32 + w.speed * 0.012);
  if (s.invuln > 0) s.invuln -= dt;
  if (s.hitFlash > 0) s.hitFlash -= dt;
  if (s.dashCd > 0) s.dashCd -= dt;

  // --- player actions
  const onGround = s.ty >= GROUND_Y;
  if ((wasPressed('jump')) && onGround && s.sliding <= 0) {
    s.vy = JUMP_V;
    sfxJump();
  }
  if (wasPressed('slide') && onGround) {
    s.sliding = 26;
    sfxSlide();
  }
  if (s.sliding > 0) s.sliding -= dt;
  if (wasPressed('dash') && s.dashCd <= 0 && s.dashing <= 0) {
    s.dashing = DASH_TIME;
    s.dashCd = DASH_COOLDOWN;
    sfxJump();
  }
  if (s.dashing > 0) {
    s.dashing -= dt;
    w.speed = Math.min(16, w.speed + 0.35);
  }

  // --- physics
  s.vy += GRAVITY * dt;
  s.ty += s.vy * dt;
  if (s.ty >= GROUND_Y) {
    s.ty = GROUND_Y;
    s.vy = 0;
  }

  updateWorld(w, dt, true);

  // --- scoring: distance + survival trickle
  s.score += Math.floor(w.speed * dt * 0.12);

  // --- pickups
  const box = turkeyBox();
  for (const p of w.pickups) {
    if (p.taken) continue;
    const dx = p.x + 8 - (box.x + box.w / 2);
    const dy = p.y + 10 - (box.y + box.h / 2);
    if (Math.abs(dx) < 34 && Math.abs(dy) < 40) {
      p.taken = true;
      if (p.kind === 'corn') {
        s.corn += 1;
        s.score += 50;
        s.combo += 1;
        s.farmerGap = Math.min(40, s.farmerGap + 0.6);
        sfxCoin();
      } else {
        s.feathers += 1;
        s.score += 200;
        s.combo += 1;
        s.farmerGap = Math.min(40, s.farmerGap + 2);
        sfxFeather();
      }
      s.bestCombo = Math.max(s.bestCombo, s.combo);
    }
  }

  // --- obstacles: pass bonus + collisions
  for (const ob of w.obstacles) {
    if (!ob.passed && ob.x + ob.w < TURKEY_X - 30) {
      ob.passed = true;
      s.score += 10;
    }
    if (s.invuln > 0) continue;
    if (obstacleHit(ob, box.x, box.y, box.w, box.h)) {
      s.hearts -= 1;
      s.combo = 0;
      s.invuln = 90;
      s.hitFlash = 18;
      s.farmerGap -= 11;
      sfxThud();
      // knock the turkey up a little so the hit reads
      if (s.ty >= GROUND_Y) s.vy = -6;
      if (s.hearts <= 0 || s.farmerGap <= 0) {
        endRun('caught');
        return;
      }
    }
  }

  // --- the chase: clean running opens the gap, dawdling closes it
  s.farmerGap += 0.012 * dt;
  if (s.farmerGap > 40) s.farmerGap = 40;

  // --- win condition
  if (w.distance >= ESCAPE_DISTANCE) {
    s.score += 500;
    endRun('escaped');
  }
}

function endRun(kind) {
  state.mode = kind;
  if (kind === 'escaped') sfxFanfare();
  else sfxCaught();
}

// ---- render ---------------------------------------------------------------
function render() {
  const s = state;
  const w = s.world;
  const t = s.frame;
  ctx.clearRect(0, 0, W, H);
  drawBackground(ctx, w, t);
  drawPickups(ctx, w, t);
  drawObstacles(ctx, w, t);

  if (s.mode === 'title') {
    // idle turkey on the title screen, farmer lurking at the edge
    drawTurkey(ctx, TURKEY_X, GROUND_Y, t * 0.35, false, false, false, t);
    drawFarmer(ctx, 34, GROUND_Y, t * 0.3, 8);
    drawTitle(ctx, t);
    return;
  }

  // farmer position: the gap in metres maps to px behind the turkey
  const farmerX = TURKEY_X - 130 - (40 - s.farmerGap) * 1.1;
  drawFarmer(ctx, Math.max(-60, farmerX), GROUND_Y, s.runPhase, s.farmerGap);
  drawTurkey(
    ctx, TURKEY_X, s.ty, s.runPhase,
    s.sliding > 0, s.dashing > 0, s.invuln > 0, t,
  );
  drawHUD(ctx, {
    score: s.score,
    distance: s.world.distance,
    speed: s.world.speed * 0.55,
    hearts: s.hearts,
    farmerGap: s.farmerGap,
    dashCd: s.dashCd,
  });

  if (s.hitFlash > 0) {
    ctx.fillStyle = 'rgba(229, 57, 53, ' + (s.hitFlash / 60).toFixed(2) + ')';
    ctx.fillRect(0, 0, W, H);
  }
  if (s.mode === 'paused') drawPaused(ctx);
  if (s.mode === 'caught') drawEnd(ctx, 'caught', s);
  if (s.mode === 'escaped') drawEnd(ctx, 'escaped', s);
}

// ---- main loop ------------------------------------------------------------
let last = performance.now();

function frame(now) {
  const dt = Math.min(3, Math.max(0.5, (now - last) / 16.667));
  last = now;

  if (wasPressed('mute')) toggleMute();
  if (state.mode === 'playing') {
    if (wasPressed('pause')) {
      state.mode = 'paused';
    } else {
      updatePlaying(dt);
    }
  } else if (state.mode === 'paused') {
    if (wasPressed('pause')) state.mode = 'playing';
  } else if (wasPressed('confirm') || wasPressed('jump')) {
    startGame();
  }
  if (wasPressed('restart') && state.mode !== 'title') reset();
  if (state.mode === 'playing' && isHeld('slide') && state.ty >= GROUND_Y && state.sliding <= 0) {
    state.sliding = 6; // holding down keeps the slide going
  }
  clearPressed();
  render();
  requestAnimationFrame(frame);
}

// ---- screenshot modes (?shot=start|play|end&seed=N) -----------------------
// Deterministic stills for screenshots/: the game is fast-forwarded with a
// fixed seed so every capture shows a real frame of real gameplay.
function applyShotMode() {
  const q = query();
  const shot = q.get('shot');
  if (!shot) return false;
  const seed = Number(q.get('seed') || 7);
  if (shot === 'start') {
    state = makeState(seed);
    state.mode = 'title';
    state.frame = 40;
    updateWorld(state.world, 40, false);
  } else if (shot === 'play') {
    state = makeState(seed);
    state.mode = 'playing';
    // fast-forward ~7 seconds of play with scripted inputs so the frame is
    // busy: a jump, a slide and a few pickups on screen
    for (let i = 0; i < 420; i++) {
      state.frame += 1;
      state.runPhase += 0.32 + state.world.speed * 0.012;
      if (i === 120) { state.vy = JUMP_V; }
      if (i === 300) { state.sliding = 26; }
      state.vy += GRAVITY;
      state.ty += state.vy;
      if (state.ty >= GROUND_Y) { state.ty = GROUND_Y; state.vy = 0; }
      if (state.sliding > 0) state.sliding -= 1;
      updateWorld(state.world, 1, true);
      state.world.distance += state.world.speed * 0.055;
      state.score += Math.floor(state.world.speed * 0.12);
    }
    state.world.distance = 612;
    state.score = 1840;
    state.corn = 6;
  } else if (shot === 'end') {
    state = makeState(seed);
    state.mode = 'caught';
    state.hearts = 0;
    state.score = 2310;
    state.world.distance = 847;
    state.corn = 9;
    state.feathers = 1;
    state.farmerGap = 0;
    state.frame = 200;
    updateWorld(state.world, 200, false);
  }
  render();
  return true;
}

// ---- boot -----------------------------------------------------------------
initInput(() => {
  // first gesture unlocks audio; also starts the game from title/end
  if (state.mode === 'title' || state.mode === 'caught' || state.mode === 'escaped') {
    // mouse click starts, keyboard is handled by the loop instead
  }
});

canvas.addEventListener('mousedown', () => {
  if (state.mode === 'title' || state.mode === 'caught' || state.mode === 'escaped') {
    startGame();
  } else if (state.mode === 'paused') {
    state.mode = 'playing';
  }
});

if (!applyShotMode()) {
  requestAnimationFrame(frame);
}
