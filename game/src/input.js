// Input: keyboard + mouse, with edge-triggered presses for UI actions.
export const input = {
  keys: new Set(),
  pressed: new Set(), // consumed once per frame by main loop
  mouse: { x: 480, y: 320, down: false, clicked: false, clickX: 0, clickY: 0 },
};

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'fire',
  ShiftLeft: 'dash', ShiftRight: 'dash',
  Enter: 'confirm',
  KeyR: 'restart',
  KeyP: 'pause', Escape: 'pause',
  KeyM: 'mute',
  Digit1: 'card1', Digit2: 'card2', Digit3: 'card3',
  Numpad1: 'card1', Numpad2: 'card2', Numpad3: 'card3',
};

export function bindInput(canvas) {
  addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (action) {
      if (!e.repeat) input.pressed.add(action);
      input.keys.add(action);
      e.preventDefault();
    }
  });
  addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (action) input.keys.delete(action);
  });
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.mouse.clicked = true;
    input.mouse.clickX = p.x;
    input.mouse.clickY = p.y;
  });
  addEventListener('mouseup', () => { input.mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function endFrame() {
  input.pressed.clear();
  input.mouse.clicked = false;
}

export function consume(action) {
  if (input.pressed.has(action)) {
    input.pressed.delete(action);
    return true;
  }
  return false;
}
