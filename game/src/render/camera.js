// The camera over the house. CLOSE, the usual view, follows the thief with about three rooms across
// the map, leaning toward where you are headed (the treasure, then the exit), so guards, cones and
// cover are big enough to read at a glance; HOUSE shows the whole puzzle at once, to plan the bells.
// Z switches between them, and the bell board's miniature always shows the whole house.

import { pickupPosition } from '../items/treasureAndSilver.js';
import { gateCentre } from '../world/tileGrid.js';

export const CLOSE_TILES_ACROSS = 32;

export function createCamera(zoom = 'close') {
  return { zoom, x: null, y: null };
}

const LEAN = 0.35;
const MAX_LEAN = 6;

/**
 * Where the camera looks: at the thief, leaning a third of the way toward the treasure (then the
 * exit), but never more than six tiles, so the thief stays well inside the view.
 */
export function cameraFocus(state) {
  const thief = state.player;
  let goal = null;
  if (!thief.hasTreasure && state.treasure) goal = pickupPosition(state, state.treasure);
  else if (state.gates) goal = gateCentre(state.house, state.gates[1]);
  if (!goal) return { x: thief.x, y: thief.y };
  let dx = (goal.x - thief.x) * LEAN;
  let dy = (goal.y - thief.y) * LEAN;
  const len = Math.hypot(dx, dy);
  if (len > MAX_LEAN) {
    dx *= MAX_LEAN / len;
    dy *= MAX_LEAN / len;
  }
  return { x: thief.x + dx, y: thief.y + dy };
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
