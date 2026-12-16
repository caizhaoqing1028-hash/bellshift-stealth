// Where everything goes on screen: a slim bar on top, the controls at the bottom, and the house as
// large as the rest of the screen allows, with panels beside it that never cover it. A wide house
// has one panel on the right (bell board, watch, legend); a square house would leave bare floor on
// both sides, so the bell board and the watch move to a panel on its left instead.

export const TOP_BAR = 60;
export const BOTTOM_BAR = 50;

export function computeLayout(cw, ch, house) {
  const square = house.width / house.height < 1.2;
  const side = Math.round(Math.min(330, Math.max(270, cw * (square ? 0.225 : 0.245))));
  const left = square ? Math.round(Math.min(300, Math.max(240, cw * 0.21))) : 0;
  const map = { x: left, y: TOP_BAR, w: cw - side - left, h: ch - TOP_BAR - BOTTOM_BAR };
  // A strip at the top of the map for the rule ribbon (two lines when the map is narrow), and room
  // round the house for the gate labels.
  const ribbonLines = map.w < 820 ? 2 : 1;
  const RIBBON = ribbonLines === 2 ? 50 : 34;
  const marginX = square ? 120 : 150;
  const s = Math.max(8, Math.floor(Math.min((map.w - marginX) / house.width, (map.h - RIBBON - 50) / house.height)));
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
    ribbonLines,
    panel: { x: cw - side, y: TOP_BAR, w: side, h: ch - TOP_BAR - BOTTOM_BAR },
    leftPanel: left ? { x: 0, y: TOP_BAR, w: left, h: ch - TOP_BAR - BOTTOM_BAR } : null,
  };
}

export function toScreen(L, x, y) {
  return { x: L.ox + x * L.s, y: L.oy + y * L.s };
}

export function toWorld(L, px, py) {
  return { x: (px - L.ox) / L.s, y: (py - L.oy) / L.s };
}
