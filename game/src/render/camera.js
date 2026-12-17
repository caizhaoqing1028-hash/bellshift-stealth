// The camera over the house. CLOSE, the usual view, follows the thief with about three rooms across
// the map, so guards, cones and cover are big enough to read at a glance (the treasure and the exit
// are pointed at from the edge when out of view); HOUSE shows the whole puzzle at once, to plan the
// bells. Z switches between them, and the bell board's miniature always shows the whole house.

export const CLOSE_TILES_ACROSS = 32;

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

export function toggleZoom(camera) {
  camera.zoom = camera.zoom === 'close' ? 'house' : 'close';
  return camera;
}

/** A camera that looks straight at a point (for staged screenshots). */
export function cameraAt(x, y, zoom = 'close') {
  return { zoom, x, y };
}
