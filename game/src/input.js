// Keyboard + mouse input. Tracks held keys and edge-triggered presses so a
// jump fires once per keypress even if the key is held down.
const held = Object.create(null);
const pressed = Object.create(null);

const KEYMAP = {
  Space: 'jump',
  ArrowUp: 'jump',
  KeyW: 'jump',
  ArrowDown: 'slide',
  KeyS: 'slide',
  ArrowRight: 'dash',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyP: 'pause',
  KeyM: 'mute',
  KeyR: 'restart',
  Enter: 'confirm',
};

export function initInput(onFirstGesture) {
  let gestured = false;
  function gesture() {
    if (!gestured) {
      gestured = true;
      if (onFirstGesture) onFirstGesture();
    }
  }
  window.addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
      e.preventDefault();
    }
    if (!held[action]) pressed[action] = true;
    held[action] = true;
    gesture();
  });
  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (action) held[action] = false;
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(held)) held[k] = false;
  });
  window.addEventListener('mousedown', gesture);
}

export function isHeld(action) {
  return !!held[action];
}

// True once for each keypress; call once per frame, then clear.
export function wasPressed(action) {
  return !!pressed[action];
}

export function clearPressed() {
  for (const k of Object.keys(pressed)) pressed[k] = false;
}
