// The camera over the house. CLOSE, the usual view, follows the thief with about three rooms across
// the map, so guards, cones and cover are big enough to read at a glance (the treasure and the exit
// are pointed at from the edge when out of view); CLOSEUP comes in nearer still, about two rooms
// across, to watch one guard's gaze at a time; HOUSE shows the whole puzzle at once, to plan the
// bells. Z steps through them, the mouse wheel zooms in and out, and the bell board's miniature
// always shows the whole house.

export const CLOSE_TILES_ACROSS = 32;
export const CLOSEUP_TILES_ACROSS = 20;
const ZOOMS = ['house', 'close', 'closeup'];

export function createCamera(zoom = 'close') {
  return { zoom, x: null, y: null };
}

/** Where the camera looks: at the thief. */
export function cameraFocus(state) {
  return { x: state.player.x, y: state.player.y };
}

/** Ease the camera toward its focus; the first frame snaps to it. */
export function followThief(camera, state, dt) {
  const focus = cameraFocus(state);
  const tx = focus.x;
  const ty = focus.y;
  if (camera.x === null || camera.y === null) {
    camera.x = tx;
    camera.y = ty;
    return camera;
  }
  const k = 1 - Math.exp(-Math.max(0, dt) * 6);
  camera.x += (tx - camera.x) * k;
  camera.y += (ty - camera.y) * k;
  return camera;
}

/** Z: close, then close-up, then the whole house, then close again. */
export function toggleZoom(camera) {
  camera.zoom = { close: 'closeup', closeup: 'house', house: 'close' }[camera.zoom] ?? 'close';
  return camera;
}

/** The mouse wheel: one step nearer (+1) or farther (-1), stopping at either end. */
export function stepZoom(camera, dir) {
  const i = Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(camera.zoom) + dir));
  camera.zoom = ZOOMS[i];
  return camera;
}

/** Is this camera following the thief (close or close-up) rather than showing the whole house? */
export function followsThief(camera) {
  return !!camera && (camera.zoom === 'close' || camera.zoom === 'closeup') && camera.x !== null;
}

/** A camera that looks straight at a point (for staged screenshots). */
export function cameraAt(x, y, zoom = 'close') {
  return { zoom, x, y };
}
