// All sounds are synthesized with WebAudio oscillators — no audio files,
// no network. The context is created lazily on the first user gesture so
// autoplay policies never block the game.
let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ac() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  } catch (e) {
    /* audio is decoration; never break the game */
  }
}

export function sfxJump() {
  tone(280, 0.16, 'sine', 0.1, 620);
}

export function sfxSlide() {
  tone(180, 0.12, 'triangle', 0.08, 90);
}

export function sfxCoin() {
  tone(880, 0.09, 'square', 0.06);
  setTimeout(() => tone(1318, 0.12, 'square', 0.06), 70);
}

export function sfxFeather() {
  tone(660, 0.1, 'sine', 0.09, 990);
  setTimeout(() => tone(990, 0.14, 'sine', 0.09, 1480), 90);
}

export function sfxThud() {
  tone(140, 0.22, 'sawtooth', 0.14, 55);
}

export function sfxGobble() {
  // two quick descending gobbles
  tone(420, 0.09, 'square', 0.07, 260);
  setTimeout(() => tone(380, 0.09, 'square', 0.07, 240), 110);
  setTimeout(() => tone(340, 0.12, 'square', 0.07, 210), 220);
}

export function sfxFanfare() {
  const notes = [523, 659, 784, 1046];
  notes.forEach((n, i) => setTimeout(() => tone(n, 0.22, 'triangle', 0.1), i * 130));
}

export function sfxCaught() {
  tone(320, 0.35, 'sawtooth', 0.12, 90);
  setTimeout(() => tone(220, 0.4, 'sawtooth', 0.1, 60), 200);
}
