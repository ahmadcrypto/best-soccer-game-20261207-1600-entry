// Keyboard and mouse: WASD or the arrow keys move the controlled player, Space
// or a mouse click shoots, P pauses, R restarts. The mouse position is also the
// shot's aim while the button is held.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let shootHeld = false;
  let mouseX = null;
  let mouseY = null;
  let clicked = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
      shootHeld = true;
      event.preventDefault();
    }
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'KeyR') actions |= ACTION_RESTART;
    if (MOVE_KEYS[event.code] || event.code === 'Space') event.preventDefault();
  }

  function onKeyUp(event) {
    keys.delete(event.code);
    if (event.code === 'Space' || event.code === 'Enter') shootHeld = false;
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  function onMouseMove(event) {
    const p = canvasPoint(event);
    mouseX = p.x;
    mouseY = p.y;
  }

  function onMouseDown(event) {
    const p = canvasPoint(event);
    mouseX = p.x;
    mouseY = p.y;
    shootHeld = true;
    clicked = true;
    actions |= ACTION_CONFIRM;
  }

  function onMouseUp() {
    shootHeld = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  /** The current movement direction, normalised, plus the shot request. */
  function read() {
    let dx = 0;
    let dy = 0;
    for (const code of keys) {
      const move = MOVE_KEYS[code];
      if (move) {
        dx += move[0];
        dy += move[1];
      }
    }
    const len = Math.hypot(dx, dy);
    const shoot = shootHeld;
    if (shoot) shootHeld = false;
    return {
      dx: len > 0 ? dx / len : 0,
      dy: len > 0 ? dy / len : 0,
      shoot,
      aimX: mouseX,
      aimY: mouseY,
    };
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  function takeClick() {
    const was = clicked;
    clicked = false;
    return was;
  }

  return { read, takeActions, takeClick };
}
