// Where everything goes on screen: a slim bar on top, the bell board and roster in a side panel, the
// controls at the bottom, and the house as large as the rest of the screen allows. Panels never
// cover the house.

export const TOP_BAR = 60;
export const BOTTOM_BAR = 50;

export function computeLayout(cw, ch, house) {
  const side = Math.round(Math.min(330, Math.max(270, cw * 0.245)));
  const map = { x: 0, y: TOP_BAR, w: cw - side, h: ch - TOP_BAR - BOTTOM_BAR };
  // A strip at the top of the map for the rule ribbon, and room round the house for gate labels.
  const RIBBON = 34;
  const s = Math.max(8, Math.floor(Math.min((map.w - 150) / house.width, (map.h - RIBBON - 50) / house.height)));
  const ox = map.x + Math.floor((map.w - s * house.width) / 2);
  const oy = map.y + RIBBON + Math.floor((map.h - RIBBON - s * house.height) / 2);
  return {
    cw,
    ch,
    side,
    map,
    s,
    ox,
    oy,
    panel: { x: cw - side, y: TOP_BAR, w: side, h: ch - TOP_BAR - BOTTOM_BAR },
  };
}

export function toScreen(L, x, y) {
  return { x: L.ox + x * L.s, y: L.oy + y * L.s };
}

export function toWorld(L, px, py) {
  return { x: (px - L.ox) / L.s, y: (py - L.oy) / L.s };
}
