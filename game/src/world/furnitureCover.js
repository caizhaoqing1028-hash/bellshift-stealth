// A room template (eight rows of eight characters) turned into the 10 x 10 tile block that slides
// around the house: its walls, its doorways, its furniture by height, its floor material, its lamps,
// hiding places, bell-ropes and loot. Everything here is in the room's own local tiles, so a room
// keeps its insides wherever the bell carries it.

export const ROOM = 10;

// What a tile is. Tall things block sight and feet; low things block feet only (and hide you while
// you sneak behind them); hiding places are tall and can be stepped into.
export const T_FLOOR = 0;
export const T_WALL = 1;
export const T_TALL = 2;
export const T_LOW = 3;
export const T_HIDE = 4;
export const T_DOOR = 5;
export const T_SHUT = 6;
export const T_VOID = 7;
export const T_GATE = 8;

// What the floor sounds like underfoot.
export const MAT_WOOD = 0;
export const MAT_SOFT = 1;
export const MAT_HARD = 2;

export const FLOOR_MATERIAL = {
  parquet: MAT_WOOD,
  walnut: MAT_WOOD,
  marble: MAT_HARD,
  terracotta: MAT_HARD,
  delft: MAT_HARD,
  flagstone: MAT_HARD,
  brass: MAT_HARD,
  rug: MAT_SOFT,
  moss: MAT_SOFT,
};

/** Furniture characters: their height class and the prop the painter draws. */
export const FURNITURE = {
  B: { kind: T_TALL, prop: 'bookcase' },
  P: { kind: T_TALL, prop: 'pillar' },
  X: { kind: T_TALL, prop: 'cabinet' },
  Y: { kind: T_TALL, prop: 'statue' },
  N: { kind: T_TALL, prop: 'gear' },
  Q: { kind: T_TALL, prop: 'telescope' },
  W: { kind: T_HIDE, prop: 'wardrobe' },
  G: { kind: T_HIDE, prop: 'clock' },
  U: { kind: T_HIDE, prop: 'curtain' },
  T: { kind: T_LOW, prop: 'table' },
  S: { kind: T_LOW, prop: 'sofa' },
  C: { kind: T_LOW, prop: 'crate' },
  H: { kind: T_LOW, prop: 'planter' },
  A: { kind: T_LOW, prop: 'piano' },
  D: { kind: T_LOW, prop: 'desk' },
  O: { kind: T_LOW, prop: 'bed' },
  F: { kind: T_LOW, prop: 'fountain' },
  V: { kind: T_LOW, prop: 'barrel' },
  L: { kind: T_LOW, prop: 'lamp' },
  l: { kind: T_LOW, prop: 'lamp' },
};

export const DOOR_TILES = {
  N: [[4, 0], [5, 0]],
  S: [[4, 9], [5, 9]],
  W: [[0, 4], [0, 5]],
  E: [[9, 4], [9, 5]],
};

export const LAMP_RADIUS = 3.4;
// A wall sconce: a smaller lamp whose pool lights a corner, not the room.
export const SCONCE_RADIUS = 2.2;

/** Build a room's local block from its template. Posts are patrol routes in interior coordinates. */
export function parseRoom(template) {
  const kind = new Uint8Array(ROOM * ROOM);
  const mat = new Uint8Array(ROOM * ROOM);
  const prop = new Array(ROOM * ROOM).fill(null);
  const base = FLOOR_MATERIAL[template.floor] ?? MAT_WOOD;
  const lamps = [];
  const hides = [];
  const ropes = [];
  const loot = [];
  const marbles = [];
  let treasureSpot = null;

  for (let y = 0; y < ROOM; y += 1) {
    for (let x = 0; x < ROOM; x += 1) {
      const i = y * ROOM + x;
      const edge = x === 0 || y === 0 || x === ROOM - 1 || y === ROOM - 1;
      kind[i] = edge ? T_WALL : T_FLOOR;
      mat[i] = base;
    }
  }
  const doors = { N: false, E: false, S: false, W: false };
  for (const side of template.doors) {
    doors[side] = true;
    for (const [x, y] of DOOR_TILES[side]) kind[y * ROOM + x] = T_DOOR;
  }

  template.map.forEach((row, iy) => {
    for (let ix = 0; ix < 8; ix += 1) {
      const ch = row[ix] ?? '.';
      const x = ix + 1;
      const y = iy + 1;
      const i = y * ROOM + x;
      const furniture = FURNITURE[ch];
      if (furniture) {
        kind[i] = furniture.kind;
        prop[i] = furniture.prop;
        if (ch === 'L' || ch === 'l') lamps.push({ x: x + 0.5, y: y + 0.5, r: ch === 'l' ? SCONCE_RADIUS : LAMP_RADIUS, lit: true });
        if (furniture.kind === T_HIDE) hides.push({ x, y, prop: furniture.prop });
      } else if (ch === '#') {
        kind[i] = T_WALL;
      } else if (ch === '~') {
        mat[i] = MAT_SOFT;
        prop[i] = 'rug';
      } else if (ch === ':') {
        mat[i] = MAT_HARD;
        prop[i] = 'tiles';
      } else if (ch === 'K') {
        treasureSpot = { x: x + 0.5, y: y + 0.5 };
      } else if (ch === '$') {
        loot.push({ x: x + 0.5, y: y + 0.5 });
      } else if (ch === 'm') {
        marbles.push({ x: x + 0.5, y: y + 0.5 });
      } else if (ch === 'R') {
        ropes.push({ x: x + 0.5, y: y + 0.5 });
        prop[i] = 'rope';
      }
    }
  });

  const posts = {};
  for (const [name, post] of Object.entries(template.posts ?? {})) {
    posts[name] = {
      ...post,
      path: (post.path ?? []).map(([px, py]) => ({ x: px + 1.5, y: py + 1.5 })),
    };
  }

  return {
    id: template.id,
    name: template.name,
    floor: template.floor,
    accent: template.accent ?? '#c9a45c',
    doors,
    kind,
    mat,
    prop,
    lamps,
    hides,
    ropes,
    loot,
    marbles,
    treasureSpot,
    posts,
  };
}

export function blocksFeet(k) {
  return k === T_WALL || k === T_TALL || k === T_LOW || k === T_HIDE || k === T_SHUT || k === T_VOID;
}

export function blocksSight(k) {
  return k === T_WALL || k === T_TALL || k === T_HIDE || k === T_SHUT;
}
