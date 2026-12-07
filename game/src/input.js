// Senja Cup — keyboard input. Movement keys are read as a direction vector
// every frame; action keys are edge-triggered, so holding X does not pass
// twenty times a second. Mouse click counts as "start" on the title screen.
export function makeInput() {
  const down = new Set();
  const pressed = new Set();
  let clickQueued = false;

  const MOVE_KEYS = {
    ArrowUp: [0, -1],
    KeyW: [0, -1],
    ArrowDown: [0, 1],
    KeyS: [0, 1],
    ArrowLeft: [-1, 0],
    KeyA: [-1, 0],
    ArrowRight: [1, 0],
    KeyD: [1, 0],
  };

  function onKeyDown(event) {
    const interesting = MOVE_KEYS[event.code] || event.code === 'Space' || event.code === 'ShiftLeft' || event.code === 'ShiftRight'
      || event.code === 'KeyX' || event.code === 'KeyP' || event.code === 'KeyR' || event.code === 'KeyM' || event.code === 'Enter';
    if (interesting) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    down.add(event.code);
  }

  function onKeyUp(event) {
    down.delete(event.code);
  }

  function onClick() {
    clickQueued = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousedown', onClick);

  return {
    moveVector() {
      let x = 0;
      let y = 0;
      for (const [code, vec] of Object.entries(MOVE_KEYS)) {
        if (down.has(code)) {
          x += vec[0];
          y += vec[1];
        }
      }
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    isDown(code) {
      return down.has(code);
    },
    wasPressed(code) {
      return pressed.has(code);
    },
    clicked() {
      return clickQueued;
    },
    sprinting() {
      return down.has('ShiftLeft') || down.has('ShiftRight');
    },
    chargingShot() {
      return down.has('Space');
    },
    endFrame() {
      pressed.clear();
      clickQueued = false;
    },
  };
}
