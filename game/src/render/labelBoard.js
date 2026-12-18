// Labels on the house never sit on one another. Each frame starts with an empty board; the room
// plates claim their places first, then every tag, callout and marker label takes the nearest free
// place to where it wants to be, a step up or down if something is already there.

let rects = [];

export function clearLabelBoard() {
  rects = [];
}

/** Hold a rectangle (a room plate, a callout) that later labels keep clear of. */
export function claimLabel(rect) {
  rects.push(rect);
}

function hits(r) {
  return rects.some((o) => r.x < o.x + o.w && r.x + r.w > o.x && r.y < o.y + o.h && r.y + r.h > o.y);
}

/** Is this rectangle free of every label held so far? */
export function labelFree(rect) {
  return !hits(rect);
}

/** How much of this rectangle other labels already cover (0 when it is free). */
export function labelOverlap(r) {
  let area = 0;
  for (const o of rects) {
    const w = Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x);
    const h = Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y);
    if (w > 0 && h > 0) area += w * h;
  }
  return area;
}

/**
 * The nearest free place for a w x h label whose top-left would be (left, top); it is then held. It
 * looks a step up or down first, then aside as well (kept within `bounds` when given), so in a crowded
 * room a label still finds a clear place near its subject rather than lying on another.
 */
export function freeLabelSpot(left, top, w, h, bounds = null) {
  const step = h + 3;
  const side = w * 0.55 + 4;
  const spots = [];
  for (let i = -6; i <= 6; i += 1) {
    for (let j = -2; j <= 2; j += 1) spots.push({ x: left + j * side, y: top + i * step, d: Math.hypot(j * side * 1.25, i * step) });
  }
  spots.sort((a, b) => a.d - b.d);
  for (const spot of spots) {
    const r = { x: spot.x, y: spot.y, w, h };
    if (bounds && (r.x < bounds.x + 2 || r.x + w > bounds.x + bounds.w - 2 || r.y < bounds.y + 2 || r.y + h > bounds.y + bounds.h - 2)) continue;
    if (!hits(r)) {
      rects.push(r);
      return r;
    }
  }
  const r = { x: left, y: top, w, h };
  rects.push(r);
  return r;
}

/**
 * The nearest free place along the same row, moving right past whatever holds the spot (a room
 * plate stepping clear of a guard who stands in its corner), at most maxShift; else a step up or down.
 */
export function freeLabelSpotAlong(left, top, w, h, maxShift) {
  let x = left;
  for (let i = 0; i < 6; i += 1) {
    const r = { x, y: top, w, h };
    const blocker = rects.find((o) => r.x < o.x + o.w && r.x + r.w > o.x && r.y < o.y + o.h && r.y + r.h > o.y);
    if (!blocker) {
      rects.push(r);
      return r;
    }
    x = blocker.x + blocker.w + 4;
    if (x - left > maxShift) break;
  }
  return freeLabelSpot(left, top, w, h);
}
