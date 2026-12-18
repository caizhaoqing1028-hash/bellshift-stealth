// A tip for the start of each heist: the first heists teach the bell, then each floor's tip names the
// guard it brings and how to beat him.

const FIRST = [
  'Watch the bell board: the room it names slides into the shaft at the next bell. Stand inside it to ride it.',
  'A doorway opens only where two doors meet. If your way is barred, wait for the bell to bring the room you need.',
  'Riding a room is safe passage: when the bell rings, its doors shut and no one outside can see in.',
];

const WING = [
  'Footmen carry lanterns: their light shows you. Keep to the dark and let the bell do the walking.',
  'Tall shelves block every gaze. Sneak (SHIFT) behind low furniture and a cone passes over you.',
  'Hounds hear every step: sneak on stone, or throw a marble (click) to send them off. Pull a bell-rope (E) to slide the next room now.',
  'Bell-headed wardens in teal: if one raises the alarm the house bell rings and the rooms shuffle faster.',
];

export function tipFor(level) {
  if (level.wing === 0 && level.num <= FIRST.length) return FIRST[level.num - 1];
  return WING[level.wing];
}
