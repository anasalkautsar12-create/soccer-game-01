// Senja Cup — keyboard and mouse input.
// One job: turn raw DOM events into a tidy per-frame input state that the
// match logic can ask about without knowing about the DOM.
import { KEYS } from './config.js';

const ACTION_KEYS = Object.keys(KEYS);

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, down: false };

  function actionOf(code) {
    for (const action of ACTION_KEYS) {
      if (KEYS[action].includes(code)) return action;
    }
    return null;
  }

  function onKeyDown(event) {
    const action = actionOf(event.code);
    if (!action) return;
    event.preventDefault();
    if (!held.has(action)) pressed.add(action);
    held.add(action);
  }

  function onKeyUp(event) {
    const action = actionOf(event.code);
    if (action) held.delete(action);
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }

  function onMouseDown(event) {
    onMouseMove(event);
    mouse.down = true;
    mouse.clicked = true;
  }

  function onMouseUp() {
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    mouse,
    isHeld(action) {
      return held.has(action);
    },
    // True once, on the frame the key went down.
    wasPressed(action) {
      return pressed.has(action);
    },
    // Call at the end of each frame: edge triggers fire exactly once.
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
