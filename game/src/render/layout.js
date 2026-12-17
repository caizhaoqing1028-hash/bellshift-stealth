// Where everything goes on screen: a slim bar on top, the controls at the bottom, the map of the house
// as large as the rest allows, and panels beside it that never cover it.
//   CLOSE view: the map fills everything left of one panel, and the camera follows the thief over a
//   house drawn about two and a half rooms across.
//   HOUSE view: the whole house fits the map. A wide house has one panel on the right; a square house
//   would leave bare floor on both sides, so its bell board and watch move to a panel on its left.

import { CLOSE_TILES_ACROSS } from './camera.js';

export const TOP_BAR = 60;
export const BOTTOM_BAR = 50;

function clamp(v, lo, hi) {
  return lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));
}

export function computeLayout(cw, ch, house, camera = null) {
  const close = !!camera && camera.zoom === 'close' && camera.x !== null;
  const square = !close && house.width / house.height < 1.2;
  const side = Math.round(Math.min(330, Math.max(270, cw * (square ? 0.225 : 0.245))));
  const left = square ? Math.round(Math.min(300, Math.max(240, cw * 0.21))) : 0;
  const map = { x: left, y: TOP_BAR, w: cw - side - left, h: ch - TOP_BAR - BOTTOM_BAR };
  // A strip at the top of the map for the rule ribbon (two lines when the map is narrow), and room
  // round the house for the gate labels.
  const ribbonLines = map.w < 820 ? 2 : 1;
  const RIBBON = ribbonLines === 2 ? 50 : 34;
  const marginX = square ? 120 : 150;
  const fit = Math.max(8, Math.floor(Math.min((map.w - marginX) / house.width, (map.h - RIBBON - 50) / house.height)));
  let s = fit;
  let ox = map.x + Math.floor((map.w - s * house.width) / 2);
  let oy = map.y + RIBBON + Math.floor((map.h - RIBBON - s * house.height) / 2);
  if (close) {
    s = Math.max(fit, Math.floor(map.w / CLOSE_TILES_ACROSS));
    const pad = Math.round(s * 1.4);
    const top = RIBBON + Math.round(s * 0.6);
    ox = Math.round(clamp(map.x + map.w / 2 - camera.x * s, map.x + map.w - house.width * s - pad, map.x + pad));
    oy = Math.round(clamp(map.y + (map.h + RIBBON) / 2 - camera.y * s, map.y + map.h - house.height * s - pad, map.y + top));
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
    ribbonLines,
    panel: { x: cw - side, y: TOP_BAR, w: side, h: ch - TOP_BAR - BOTTOM_BAR },
    leftPanel: left ? { x: 0, y: TOP_BAR, w: left, h: ch - TOP_BAR - BOTTOM_BAR } : null,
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
