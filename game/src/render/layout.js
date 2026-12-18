// Where everything goes on screen: a slim bar on top with the rule of the game under it, the controls
// at the bottom, the map of the house as large as the rest allows, and panels beside it that never
// cover it.
//   CLOSE view: the map fills everything left of one panel, and the camera follows the thief over a
//   house drawn about three rooms across; a small house that nearly fits is shown whole instead.
//   HOUSE view: the whole house fits the map. A wide house has one panel on the right; a square house
//   would leave bare floor on both sides, so its bell board and watch move to a panel on its left.

import { CLOSE_TILES_ACROSS, CLOSEUP_TILES_ACROSS, followsThief } from './camera.js';

export const TOP_BAR = 60;
export const RULE_STRIP = 50;
export const BOTTOM_BAR = 50;
export const NARRATION_BAND = 40;

function clamp(v, lo, hi) {
  return lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));
}

export function computeLayout(cw, ch, house, camera = null) {
  const close = followsThief(camera);
  const closeup = close && camera.zoom === 'closeup';
  const square = !close && house.width / house.height < 1.2;
  const side = Math.round(Math.min(310, Math.max(262, cw * (square ? 0.215 : 0.225))));
  const left = square ? Math.round(Math.min(300, Math.max(240, cw * 0.21))) : 0;
  // The rule of the game has its own strip under the top bar, so nothing covers the house.
  const top = TOP_BAR + RULE_STRIP;
  const map = { x: left, y: top, w: cw - side - left, h: ch - top - BOTTOM_BAR };
  const marginX = square ? 120 : 150;
  const fit = Math.max(8, Math.floor(Math.min((map.w - marginX) / house.width, (map.h - 50) / house.height)));
  let s = fit;
  let ox = map.x + Math.floor((map.w - s * house.width) / 2);
  let oy = map.y + Math.floor((map.h - s * house.height) / 2);
  if (close) {
    s = Math.max(fit, Math.floor(map.w / (closeup ? CLOSEUP_TILES_ACROSS : CLOSE_TILES_ACROSS)));
    const wide = house.width * s;
    const tall = house.height * s;
    if (wide <= map.w * 1.1 && tall <= map.h * 1.1) {
      // A small house that nearly fits is shown whole and centred, with room round it for the gates
      // and their signs and, along the bottom, for the narration line.
      s = Math.min(s, Math.floor((map.h - 64 - NARRATION_BAND) / house.height), Math.floor((map.w - 70) / house.width));
      ox = map.x + Math.floor((map.w - s * house.width) / 2);
      oy = map.y + Math.floor((map.h - NARRATION_BAND - 20 - s * house.height) / 2);
    } else {
      const pad = Math.round(s * 1.4);
      ox = Math.round(clamp(map.x + map.w / 2 - camera.x * s, map.x + map.w - wide - pad, map.x + pad));
      oy = Math.round(clamp(map.y + map.h / 2 - camera.y * s, map.y + map.h - tall - pad, map.y + pad));
    }
  }
  return {
    cw,
    ch,
    side,
    map,
    s,
    ox,
    oy,
    close,
    closeup,
    panel: { x: cw - side, y: top, w: side, h: ch - top - BOTTOM_BAR },
    leftPanel: left ? { x: 0, y: top, w: left, h: ch - top - BOTTOM_BAR } : null,
  };
}

/** Is a point of the house (in tiles) on the map right now, with `inset` pixels to spare? */
export function onMap(L, x, y, inset = 0) {
  const px = L.ox + x * L.s;
  const py = L.oy + y * L.s;
  return px >= L.map.x + inset && px <= L.map.x + L.map.w - inset && py >= L.map.y + inset && py <= L.map.y + L.map.h - inset;
}

export function toScreen(L, x, y) {
  return { x: L.ox + x * L.s, y: L.oy + y * L.s };
}

export function toWorld(L, px, py) {
  return { x: (px - L.ox) / L.s, y: (py - L.oy) / L.s };
}
