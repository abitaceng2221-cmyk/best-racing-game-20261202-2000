// Keyboard and mouse input. Driving keys are polled every frame; one-shot
// keys (start, pause, restart, mute) fire callbacks. Holding the mouse
// button on the track also drives: the car steers toward the pointer and
// accelerates, which makes the game playable with mouse alone.

const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
]);

export function createInput(canvas) {
  const held = new Set();
  const handlers = new Map();
  const mouse = { x: 0, y: 0, down: false };

  window.addEventListener('keydown', (event) => {
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    if (!event.repeat) {
      const fn = handlers.get(event.code);
      if (fn) fn();
    }
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.down = false;
  });

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  }
  canvas.addEventListener('pointermove', toCanvas);
  canvas.addEventListener('pointerdown', (event) => {
    toCanvas(event);
    mouse.down = true;
    const fn = handlers.get('pointerdown');
    if (fn) fn(mouse.x, mouse.y);
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });

  return {
    mouse,
    on(code, fn) { handlers.set(code, fn); },
    // Driving controls from the keyboard, or null when no driving key is
    // held so the caller can fall back to mouse driving.
    keyboardControls() {
      const up = held.has('ArrowUp') || held.has('KeyW');
      const down = held.has('ArrowDown') || held.has('KeyS');
      const left = held.has('ArrowLeft') || held.has('KeyA');
      const right = held.has('ArrowRight') || held.has('KeyD');
      if (!up && !down && !left && !right && !held.has('Space')) return null;
      return {
        throttle: up ? 1 : down ? -1 : 0,
        steer: (right ? 1 : 0) - (left ? 1 : 0),
        handbrake: held.has('Space'),
      };
    },
  };
}
