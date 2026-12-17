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

/** The nearest free place for a w x h label whose top-left would be (left, top); it is then held. */
export function freeLabelSpot(left, top, w, h) {
  const step = h + 3;
  for (let i = 0; i <= 8; i += 1) {
    const k = i === 0 ? 0 : (i % 2 === 1 ? 1 : -1) * Math.ceil(i / 2);
    const r = { x: left, y: top + k * step, w, h };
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
