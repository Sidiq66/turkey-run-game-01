// All art is drawn with canvas paths — no image files, no network.
// Palette: warm Thanksgiving afternoon (amber sky, russet farm, green field).
import { GROUND_Y } from './world.js';

export const W = 960;
export const H = 540;

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

export function drawBackground(ctx, world, t) {
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#f7b733');
  sky.addColorStop(0.55, '#f6c453');
  sky.addColorStop(1, '#eeb25e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y);

  // low sun
  ctx.fillStyle = '#fff3b0';
  ellipse(ctx, 830, 84, 34, 34);
  ctx.fillStyle = 'rgba(255, 243, 176, 0.35)';
  ellipse(ctx, 830, 84, 52, 52);

  // clouds
  ctx.fillStyle = 'rgba(255, 250, 235, 0.9)';
  for (const c of world.clouds) {
    ellipse(ctx, c.x, c.y, 46 * c.s, 16 * c.s);
    ellipse(ctx, c.x + 30 * c.s, c.y + 4, 34 * c.s, 13 * c.s);
    ellipse(ctx, c.x - 32 * c.s, c.y + 5, 30 * c.s, 12 * c.s);
  }

  // far hills
  ctx.fillStyle = '#c98a3d';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 16) {
    ctx.lineTo(x, GROUND_Y - 66 - Math.sin((x + t * 0.12) * 0.006) * 26);
  }
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // near hill band + trees
  ctx.fillStyle = '#a86f2c';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 16) {
    ctx.lineTo(x, GROUND_Y - 26 - Math.sin((x + t * 0.3) * 0.01) * 10);
  }
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  for (const tree of world.trees) {
    const tx = tree.x;
    const ty = GROUND_Y - 8;
    const s = tree.s;
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(tx - 4 * s, ty - 52 * s, 8 * s, 52 * s);
    ctx.fillStyle = tree.kind === 0 ? '#c0392b' : tree.kind === 1 ? '#d2691e' : '#e67e22';
    ellipse(ctx, tx, ty - 62 * s, 26 * s, 30 * s);
    ellipse(ctx, tx - 18 * s, ty - 46 * s, 16 * s, 18 * s);
    ellipse(ctx, tx + 18 * s, ty - 46 * s, 16 * s, 18 * s);
  }

  // field
  ctx.fillStyle = '#7fae4c';
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = '#6f9c3f';
  ctx.fillRect(0, GROUND_Y, W, 10);
  // furrows scrolling with the world
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 3;
  const off = (t * 0.9) % 64;
  for (let x = -off; x < W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 14);
    ctx.lineTo(x + 26, H);
    ctx.stroke();
  }

  // falling leaves
  for (const l of world.leaves) {
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.rotate(l.rot);
    ctx.fillStyle = l.color;
    ctx.fillRect(-l.size / 2, -l.size / 4, l.size, l.size / 2);
    ctx.restore();
  }
}

function drawCorn(ctx, x, y, bob) {
  const yy = y + Math.sin(bob) * 3;
  ctx.save();
  ctx.translate(x, yy);
  ctx.rotate(-0.5);
  ctx.fillStyle = '#2e7d32';
  ctx.beginPath();
  ctx.moveTo(-4, 6);
  ctx.lineTo(-14, 18);
  ctx.lineTo(2, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffca28';
  rr(ctx, -7, -14, 14, 22, 7);
  ctx.fillStyle = '#f9a825';
  for (let i = -1; i <= 1; i++) {
    ctx.fillRect(i * 4 - 1, -12, 2, 18);
  }
  ctx.restore();
}

function drawFeather(ctx, x, y, bob) {
  const yy = y + Math.sin(bob) * 4;
  ctx.save();
  ctx.translate(x, yy);
  ctx.rotate(0.4 + Math.sin(bob * 0.7) * 0.15);
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ff8f00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, 18);
  ctx.stroke();
  ctx.restore();
}

export function drawPickups(ctx, world, t) {
  for (const p of world.pickups) {
    if (p.kind === 'corn') drawCorn(ctx, p.x + 8, p.y + 10, t * 0.08 + p.x * 0.01);
    else drawFeather(ctx, p.x + 8, p.y + 10, t * 0.1 + p.x * 0.01);
  }
}

function drawFence(ctx, ob) {
  ctx.fillStyle = '#8d5a2b';
  ctx.fillRect(ob.x, ob.y + 8, 5, ob.h - 8);
  ctx.fillRect(ob.x + ob.w - 5, ob.y + 8, 5, ob.h - 8);
  ctx.fillStyle = '#a9713a';
  ctx.fillRect(ob.x - 4, ob.y + 12, ob.w + 8, 9);
  ctx.fillRect(ob.x - 4, ob.y + 34, ob.w + 8, 9);
}

function drawHay(ctx, ob) {
  ctx.fillStyle = '#d9a441';
  ellipse(ctx, ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 2, ob.h / 2);
  ctx.strokeStyle = '#b07f2a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 2 - 6, ob.h / 2 - 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 2 - 14, ob.h / 2 - 14, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawOven(ctx, ob, t) {
  // the dreaded oven: black iron box, glowing door, heat shimmer
  ctx.fillStyle = '#2b2b2e';
  rr(ctx, ob.x, ob.y, ob.w, ob.h, 6);
  ctx.fillStyle = '#ff5722';
  rr(ctx, ob.x + 10, ob.y + 18, ob.w - 20, 34, 4);
  ctx.fillStyle = '#ffcc80';
  rr(ctx, ob.x + 14, ob.y + 22, ob.w - 28, 26, 3);
  ctx.fillStyle = '#ff7043';
  ctx.beginPath();
  ctx.moveTo(ob.x + 16, ob.y + 44);
  ctx.lineTo(ob.x + 26, ob.y + 30);
  ctx.lineTo(ob.x + 34, ob.y + 44);
  ctx.lineTo(ob.x + 44, ob.y + 30);
  ctx.lineTo(ob.x + 52, ob.y + 44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eceff1';
  ctx.fillRect(ob.x + 8, ob.y + 62, ob.w - 16, 5);
  ctx.fillStyle = '#90a4ae';
  for (let i = 0; i < 3; i++) ctx.fillRect(ob.x + 12 + i * 16, ob.y + 72, 10, 10);
  // heat wobble above the chimney
  ctx.strokeStyle = 'rgba(255, 120, 40, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const hx = ob.x + ob.w / 2;
  ctx.moveTo(hx - 8, ob.y - 4);
  ctx.quadraticCurveTo(hx - 2, ob.y - 14 - Math.sin(t * 0.2) * 3, hx - 6, ob.y - 24);
  ctx.moveTo(hx + 8, ob.y - 4);
  ctx.quadraticCurveTo(hx + 14, ob.y - 14 + Math.cos(t * 0.2) * 3, hx + 10, ob.y - 24);
  ctx.stroke();
}

function drawKnife(ctx, ob) {
  // hangs from a branch, swings; slide under it — the blade tip stops 48px
  // above the ground, so a sliding turkey clears it and a standing one does not
  const lean = Math.sin(ob.phase) * 26;
  const topX = ob.x + ob.w / 2;
  const tipX = topX + lean;
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(topX, GROUND_Y - 158);
  ctx.lineTo(tipX, GROUND_Y - 148);
  ctx.stroke();
  ctx.save();
  ctx.translate(tipX, GROUND_Y - 118 + 35);
  ctx.rotate(Math.sin(ob.phase) * 0.35);
  // blade (70 tall, tip 48px above the ground)
  ctx.fillStyle = '#cfd8dc';
  ctx.beginPath();
  ctx.moveTo(-9, -35);
  ctx.lineTo(9, -35);
  ctx.lineTo(9, 18);
  ctx.lineTo(0, 35);
  ctx.lineTo(-9, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eceff1';
  ctx.fillRect(-9, -35, 4, 53);
  // handle
  ctx.fillStyle = '#4e342e';
  rr(ctx, -11, -55, 22, 22, 5);
  ctx.restore();
}

function drawScarecrow(ctx, ob) {
  const cx = ob.x + ob.w / 2;
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, ob.y + 30);
  ctx.lineTo(cx, GROUND_Y);
  ctx.moveTo(cx - 22, ob.y + 44);
  ctx.lineTo(cx + 22, ob.y + 44);
  ctx.stroke();
  ctx.fillStyle = '#fdd835';
  ellipse(ctx, cx, ob.y + 14, 13, 13);
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(cx - 13, ob.y + 2, 26, 6);
  ctx.fillStyle = '#8d6e63';
  rr(ctx, cx - 20, ob.y + 34, 40, 34, 4);
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(cx - 20, ob.y + 34);
  ctx.lineTo(cx + 20, ob.y + 34);
  ctx.lineTo(cx, ob.y + 52);
  ctx.closePath();
  ctx.fill();
}

function drawPuddle(ctx, ob) {
  ctx.fillStyle = '#7a5c2e';
  ellipse(ctx, ob.x + ob.w / 2, ob.y + 7, ob.w / 2, 8);
  ctx.fillStyle = 'rgba(120, 80, 20, 0.5)';
  ellipse(ctx, ob.x + ob.w / 2, ob.y + 4, ob.w / 2 - 8, 5);
}

export function drawObstacles(ctx, world, t) {
  for (const ob of world.obstacles) {
    if (ob.type === 'fence') drawFence(ctx, ob);
    else if (ob.type === 'hay') drawHay(ctx, ob);
    else if (ob.type === 'oven') drawOven(ctx, ob, t);
    else if (ob.type === 'knife') drawKnife(ctx, ob);
    else if (ob.type === 'scarecrow') drawScarecrow(ctx, ob);
    else if (ob.type === 'puddle') drawPuddle(ctx, ob);
  }
}

// The hero: Giblet the turkey. runPhase drives leg/wing animation;
// sliding squashes the body low, dashing leans it forward.
export function drawTurkey(ctx, x, y, runPhase, sliding, dashing, invuln, t) {
  ctx.save();
  if (invuln && Math.floor(t / 4) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.translate(x, y);
  if (dashing) ctx.rotate(0.18);
  const legSwing = Math.sin(runPhase) * 10;
  // legs
  ctx.strokeStyle = '#e65100';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(6, -8);
  ctx.lineTo(6 - legSwing, 0);
  ctx.stroke();
  // tail feathers fanned behind
  const featherCols = ['#8d4a1f', '#a65a24', '#c0392b', '#d2691e', '#8d4a1f'];
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + i * 0.45 + Math.sin(runPhase * 0.5) * 0.04;
    ctx.save();
    ctx.translate(-22, -26);
    ctx.rotate(a);
    ctx.fillStyle = featherCols[i];
    ctx.beginPath();
    ctx.ellipse(-12, 0, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // body
  ctx.fillStyle = '#6d3f1d';
  if (sliding) {
    ellipse(ctx, 0, -16, 34, 14);
  } else {
    ellipse(ctx, 0, -24, 26, 26);
  }
  ctx.fillStyle = '#8d5524';
  ellipse(ctx, 2, -26, 18, 18);
  // wing
  ctx.fillStyle = '#5d2f14';
  const flap = Math.sin(runPhase * 1.4) * 4;
  ctx.beginPath();
  ctx.ellipse(-2, -24 + flap, 13, 8, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // head + neck
  ctx.fillStyle = '#7b4b26';
  ctx.fillRect(16, -52, 9, 30);
  ctx.fillStyle = '#c0392b';
  ellipse(ctx, 22, -54, 10, 11);
  // beak
  ctx.fillStyle = '#f39c12';
  ctx.beginPath();
  ctx.moveTo(30, -56);
  ctx.lineTo(42, -52);
  ctx.lineTo(30, -48);
  ctx.closePath();
  ctx.fill();
  // wattle
  ctx.fillStyle = '#e74c3c';
  ellipse(ctx, 30, -44, 3, 6);
  // eye
  ctx.fillStyle = '#fff';
  ellipse(ctx, 25, -57, 3.4, 3.4);
  ctx.fillStyle = '#111';
  ellipse(ctx, 26, -57, 1.8, 1.8);
  ctx.restore();
}

// Farmer Bram, chasing from behind. The closer he is, the bigger the threat.
export function drawFarmer(ctx, x, y, runPhase, gapM) {
  const scale = 1 + Math.max(0, 0.35 - gapM * 0.01);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const legSwing = Math.sin(runPhase * 1.2) * 12;
  // legs
  ctx.strokeStyle = '#37474f';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-5, -34);
  ctx.lineTo(-5 + legSwing, 0);
  ctx.moveTo(5, -34);
  ctx.lineTo(5 - legSwing, 0);
  ctx.stroke();
  // body + apron
  ctx.fillStyle = '#5d4037';
  rr(ctx, -16, -78, 32, 46, 8);
  ctx.fillStyle = '#eceff1';
  rr(ctx, -12, -66, 24, 34, 4);
  // arm reaching forward
  ctx.strokeStyle = '#e8b88a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(10, -66);
  ctx.lineTo(26, -58 + Math.sin(runPhase) * 3);
  ctx.stroke();
  // head + hat
  ctx.fillStyle = '#e8b88a';
  ellipse(ctx, 0, -88, 13, 13);
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(-14, -100, 28, 6);
  ctx.fillRect(-9, -116, 18, 18);
  // angry eyes + moustache
  ctx.fillStyle = '#111';
  ctx.fillRect(4, -92, 4, 2);
  ctx.fillStyle = '#4e342e';
  ctx.fillRect(-2, -82, 12, 3);
  ctx.restore();
}

export function drawHUD(ctx, s) {
  ctx.save();
  ctx.fillStyle = 'rgba(43, 26, 18, 0.72)';
  rr(ctx, 12, 10, 300, 64, 10);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE ' + s.score, 24, 36);
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(s.distance.toFixed(0) + ' m  ·  ' + s.speed.toFixed(1) + ' m/s', 24, 60);
  // hearts
  for (let i = 0; i < 3; i++) {
    const hx = 340 + i * 34;
    const hy = 34;
    ctx.fillStyle = i < s.hearts ? '#e53935' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 8);
    ctx.bezierCurveTo(hx - 12, hy - 4, hx - 6, hy - 12, hx, hy - 4);
    ctx.bezierCurveTo(hx + 6, hy - 12, hx + 12, hy - 4, hx, hy + 8);
    ctx.fill();
  }
  // farmer gap bar (right side)
  ctx.fillStyle = 'rgba(43, 26, 18, 0.72)';
  rr(ctx, W - 268, 10, 256, 64, 10);
  ctx.fillStyle = '#ffcc80';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('FARMER BRAM', W - 256, 30);
  const frac = Math.max(0, Math.min(1, s.farmerGap / 40));
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, W - 256, 40, 232, 12, 6);
  ctx.fillStyle = frac > 0.5 ? '#66bb6a' : frac > 0.25 ? '#ffa726' : '#ef5350';
  rr(ctx, W - 256, 40, 232 * frac, 12, 6);
  ctx.fillStyle = '#fff';
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(s.farmerGap.toFixed(0) + ' m behind', W - 256, 66);
  // dash cooldown pip
  if (s.dashCd > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('DASH…', 24, 92);
  }
  ctx.restore();
}

function panel(ctx, title, lines, accent) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 12, 8, 0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff8e7';
  rr(ctx, W / 2 - 290, 92, 580, 356, 16);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#5d2f14';
  ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, W / 2, 152);
  ctx.fillStyle = '#4e342e';
  ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
  let y = 196;
  for (const line of lines) {
    ctx.fillText(line, W / 2, y);
    y += 28;
  }
  ctx.restore();
}

export function drawTitle(ctx, t) {
  panel(ctx, 'GOBBLE DASH', [
    'The Great Turkey Escape',
    '',
    'Thanksgiving morning. Farmer Bram is coming',
    'for Giblet the turkey — RUN!',
    '',
    'SPACE / ↑  jump      ↓  slide under knives',
    '→ / SHIFT  dash      P  pause      M  mute',
    'Click or press ENTER to start',
  ], '#c0392b');
  ctx.save();
  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Reach the forest 1500 m away — dodge ovens, knives and fences.', W / 2, 428);
  ctx.restore();
}

export function drawEnd(ctx, kind, s) {
  if (kind === 'escaped') {
    panel(ctx, 'ESCAPED!', [
      'Giblet made it to the forest!',
      'Farmer Bram is still looking in the barn.',
      '',
      'Final score: ' + s.score + '   ·   Distance: ' + s.world.distance.toFixed(0) + ' m',
      'Corn collected: ' + s.corn + '   ·   Golden feathers: ' + s.feathers,
      '',
      'Press R or click to run again',
    ], '#2e7d32');
  } else {
    panel(ctx, 'CAUGHT!', [
      'Farmer Bram got his turkey after all.',
      'Thanksgiving dinner is served…',
      '',
      'Score: ' + s.score + '   ·   Distance: ' + s.world.distance.toFixed(0) + ' m',
      'Corn collected: ' + s.corn + '   ·   Golden feathers: ' + s.feathers,
      '',
      'Press R or click to try again',
    ], '#c0392b');
  }
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 12, 8, 0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', W / 2, H / 2 - 8);
  ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press P to keep running', W / 2, H / 2 + 28);
  ctx.restore();
}
