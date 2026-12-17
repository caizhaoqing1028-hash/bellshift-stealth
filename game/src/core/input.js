// Keyboard and mouse, read once a frame. Held keys are a set; presses are edges the game consumes,
// so a tap is never lost between two fixed simulation steps.

const BLOCKED = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab']);

export function createInput(canvas) {
  const held = new Set();
  const pressed = [];
  const mouse = { x: 0, y: 0, clicks: [], inside: false };

  window.addEventListener('keydown', (event) => {
    if (BLOCKED.has(event.code)) event.preventDefault();
    if (!held.has(event.code)) pressed.push(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => held.clear());

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toCanvas(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.clicks.push({ x: p.x, y: p.y, button: event.button });
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  // The wheel zooms the camera: read as a press, WheelUp (nearer) or WheelDown (farther).
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    if (event.deltaY) pressed.push(event.deltaY < 0 ? 'WheelUp' : 'WheelDown');
  }, { passive: false });

  return {
    held,
    mouse,
    /** True while any of the codes is held. */
    isDown(...codes) {
      return codes.some((code) => held.has(code));
    },
    /** Take this frame's key presses (each is returned once). */
    takePresses() {
      return pressed.splice(0, pressed.length);
    },
    /** Take this frame's mouse clicks. */
    takeClicks() {
      return mouse.clicks.splice(0, mouse.clicks.length);
    },
  };
}
