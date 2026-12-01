import { BUFFER, HEIGHT, WIDTH } from './config.js';

export function createInput(canvas, action, clock) {
  const keys = new Set();
  const presses = new Float64Array(8);
  let read = 0;
  let count = 0;
  const input = { keys, pointer: false, mouse: false, x: 0, y: 0, release: -1, holdStart: 0, heldFor: 0 };
  const fire = () => keys.has('Space') || input.mouse;
  function changeFire(previous) {
    if (!previous && fire()) {
      if (count < presses.length) {
        presses[(read + count) % presses.length] = clock() + BUFFER;
        count++;
      }
      input.holdStart = clock();
    }
    if (previous && !fire()) {
      input.heldFor = clock() - input.holdStart;
      input.release = clock() + BUFFER;
    }
  }
  input.consumePress = time => {
    while (count > 0) {
      const expires = presses[read];
      read = (read + 1) % presses.length;
      count--;
      if (expires >= time) return true;
    }
    return false;
  };
  function locate(event) {
    const bounds = canvas.getBoundingClientRect();
    input.x = (event.clientX - bounds.left) * WIDTH / bounds.width;
    input.y = (event.clientY - bounds.top) * HEIGHT / bounds.height;
    input.pointer = true;
  }
  window.addEventListener('keydown', event => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    if (action(event.code)) return;
    const previous = fire();
    keys.add(event.code);
    if (event.code.startsWith('Arrow') || ['KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(event.code)) input.pointer = false;
    changeFire(previous);
  });
  window.addEventListener('keyup', event => {
    const previous = fire();
    keys.delete(event.code);
    changeFire(previous);
  });
  canvas.addEventListener('pointermove', locate);
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    locate(event);
    if (action('Click', input.x, input.y)) return;
    canvas.setPointerCapture(event.pointerId);
    const previous = fire();
    input.mouse = true;
    changeFire(previous);
  });
  window.addEventListener('pointerup', event => {
    if (event.button !== 0) return;
    const previous = fire();
    input.mouse = false;
    changeFire(previous);
  });
  input.clear = () => {
    keys.clear();
    input.mouse = false;
    count = read = 0;
    input.release = -1;
    input.holdStart = input.heldFor = 0;
  };
  window.addEventListener('blur', input.clear);
  window.addEventListener('pointercancel', input.clear);
  return input;
}
