// Builds a heist from a short recipe and a seed: which rooms of the wing stand in which slots, where
// the shaft starts, the loop the bell drives it round (a ping-pong, a 2x2 turn, a ring round a
// block), the gates, the treasure's room, and who is on duty where. The same recipe and seed always
// build the same house; tools/find-seeds.mjs picks seeds whose houses need the bell to be solved.

import { createRng, rngPick } from '../core/rng.js';

export const WING_ROOMS = [
  ['hall', 'parlour', 'dining', 'music', 'study', 'billiards', 'gallery', 'kitchen'],
  ['library', 'reading', 'maproom', 'scriptorium', 'archive', 'observatory', 'chapel', 'bedroom', 'gallery', 'study'],
  ['orangery', 'glasshouse', 'fernery', 'aviary', 'kennels', 'potting', 'fountain', 'kitchen', 'dining'],
  ['clockroom', 'cellar', 'boiler', 'strongroom', 'servants', 'laundry', 'gearwell', 'kitchen', 'archive', 'library'],
];

const NAMES = {
  footman: ['Albery', 'Pim', 'Hobb', 'Wendle', 'Crake', 'Ostler', 'Mabb', 'Tuttle', 'Fenwick', 'Sprigg', 'Dunmore', 'Quill'],
  porter: ['Grigg', 'Bastable', 'Mott', 'Pellow', 'Starke', 'Thrupp', 'Varley'],
  hound: ['Biscuit', 'Nettle', 'Gristle', 'Bramble', 'Snuff', 'Pepper'],
  warden: ['Warden Thole', 'Warden Ivo', 'Warden Lusk', 'Warden Abernethy', 'Warden Penhallow'],
};

const KIND_OF = { F: 'footman', P: 'porter', H: 'hound', W: 'warden' };
const STEP_LETTER = (dc, dr) => (dc === 1 ? 'R' : dc === -1 ? 'L' : dr === 1 ? 'D' : 'U');

/** The ring of slots round a block of bw x bh slots whose top-left is (bc, br), clockwise. */
function blockRing(bc, br, bw, bh) {
  const ring = [];
  for (let c = 0; c < bw; c += 1) ring.push([bc + c, br]);
  for (let r = 1; r < bh; r += 1) ring.push([bc + bw - 1, br + r]);
  for (let c = bw - 2; c >= 0; c -= 1) ring.push([bc + c, br + bh - 1]);
  for (let r = bh - 2; r >= 1; r -= 1) ring.push([bc, br + r]);
  return ring;
}

/** Every bell loop the shaft can run from where it stands: ping-pongs and rings round blocks. */
export function shaftLoops(cols, rows, hole) {
  const loops = [];
  for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c = hole.c + dc;
    const r = hole.r + dr;
    if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
    loops.push({ kind: 'pingpong', moves: STEP_LETTER(dc, dr) + STEP_LETTER(-dc, -dr) });
  }
  for (let bw = 2; bw <= cols; bw += 1) {
    for (let bh = 2; bh <= rows; bh += 1) {
      for (let bc = 0; bc + bw <= cols; bc += 1) {
        for (let br = 0; br + bh <= rows; br += 1) {
          const ring = blockRing(bc, br, bw, bh);
          const at = ring.findIndex(([c, r]) => c === hole.c && r === hole.r);
          if (at < 0) continue;
          for (const dir of [1, -1]) {
            let moves = '';
            for (let i = 0; i < ring.length; i += 1) {
              const a = ring[(at + i * dir + ring.length * 2) % ring.length];
              const b = ring[(at + (i + 1) * dir + ring.length * 2) % ring.length];
              moves += STEP_LETTER(b[0] - a[0], b[1] - a[1]);
            }
            loops.push({ kind: `ring${ring.length}`, moves });
          }
        }
      }
    }
  }
  return loops;
}

function gateCodes(cols, rows) {
  const codes = [];
  for (let c = 0; c < cols; c += 1) codes.push(`N${c}`, `S${c}`);
  for (let r = 0; r < rows; r += 1) codes.push(`W${r}`, `E${r}`);
  return codes;
}

function slotOfGate(code, cols, rows) {
  const i = Number.parseInt(code.slice(1), 10);
  if (code[0] === 'N') return i;
  if (code[0] === 'S') return (rows - 1) * cols + i;
  if (code[0] === 'W') return i * cols;
  return i * cols + cols - 1;
}

function shuffled(rng, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The heist a recipe and its seed describe, in the same shape as a hand-made level. */
export function buildHeistFromRecipe(recipe) {
  const rng = createRng(recipe.seed * 7919 + recipe.wing * 104729 + recipe.num * 31);
  const [cols, rows] = recipe.size;
  const slots = cols * rows;
  // The wing's own rooms first; a big house borrows rooms from the rest of the hall.
  const own = shuffled(rng, recipe.rooms ?? WING_ROOMS[recipe.wing]);
  const borrowed = shuffled(rng, WING_ROOMS.flat().filter((id, i, all) => all.indexOf(id) === i && !own.includes(id)));
  const picked = [...own, ...borrowed].slice(0, slots - 1);
  if (recipe.treasureRoom && !picked.includes(recipe.treasureRoom)) picked[Math.floor(rng() * picked.length)] = recipe.treasureRoom;
  const holeSlot = Math.floor(rng() * slots);
  const hole = { c: holeSlot % cols, r: Math.floor(holeSlot / cols) };
  const loops = shaftLoops(cols, rows, hole).filter((l) => (recipe.loops ? recipe.loops.includes(l.kind) : l.kind !== 'pingpong' || slots <= 4));
  const loop = rngPick(rng, loops.length ? loops : shaftLoops(cols, rows, hole));
  // The slots the shaft passes through: rooms there move with the bell.
  const ring = new Set([holeSlot]);
  let walker = { ...hole };
  const DELTA = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  for (const letter of loop.moves) {
    walker = { c: walker.c + DELTA[letter][0], r: walker.r + DELTA[letter][1] };
    ring.add(walker.r * cols + walker.c);
  }
  const grid = [];
  let k = 0;
  for (let i = 0; i < slots; i += 1) grid.push(i === holeSlot ? null : picked[k++]);
  // The treasure sits in a room the bell moves, so the bell decides when it can be reached.
  const ringSlots = [...ring].filter((i) => i !== holeSlot);
  if (recipe.treasureRoom) {
    const at = grid.indexOf(recipe.treasureRoom);
    const to = rngPick(rng, ringSlots);
    [grid[at], grid[to]] = [grid[to], grid[at]];
  }
  const codes = gateCodes(cols, rows);
  const ringGates = codes.filter((c) => ring.has(slotOfGate(c, cols, rows)));
  const exit = rngPick(rng, ringGates.length && rng() < 0.75 ? ringGates : codes);
  const exitSlot = slotOfGate(exit, cols, rows);
  const calm = codes.filter((c) => c[0] !== exit[0] && slotOfGate(c, cols, rows) !== exitSlot && !ring.has(slotOfGate(c, cols, rows)));
  const entry = rngPick(rng, calm.length ? calm : codes.filter((c) => c[0] !== exit[0] && slotOfGate(c, cols, rows) !== exitSlot));
  const entrySlot = slotOfGate(entry, cols, rows);
  const roomsHere = grid.filter((g) => g !== null);
  const movers = ringSlots.map((i) => grid[i]).filter((r) => r && r !== grid[entrySlot]);
  const treasureRoom = recipe.treasureRoom && roomsHere.includes(recipe.treasureRoom) && grid[entrySlot] !== recipe.treasureRoom
    ? recipe.treasureRoom
    : rngPick(rng, movers.length ? movers : roomsHere.filter((r) => r !== grid[entrySlot]));

  const guards = [];
  const used = new Map();
  const names = {};
  for (const kind of Object.keys(NAMES)) names[kind] = shuffled(rng, NAMES[kind]);
  const candidates = shuffled(rng, roomsHere.filter((r) => r !== grid[entrySlot]));
  let roomIndex = 0;
  for (const letter of recipe.guards) {
    const kind = KIND_OF[letter];
    let room;
    if (guards.length === 0 && kind !== 'porter') room = treasureRoom;
    else {
      room = candidates[roomIndex % candidates.length];
      roomIndex += 1;
      if ((used.get(room) ?? 0) >= 1 && candidates.length > guards.length) {
        room = candidates.find((r) => !used.has(r)) ?? room;
      }
    }
    used.set(room, (used.get(room) ?? 0) + 1);
    const post = kind === 'porter' ? 'watch' : rngPick(rng, kind === 'warden' ? ['loop', 'loop', 'across'] : ['loop', 'across']);
    guards.push([kind, names[kind].shift(), room, post]);
  }
  return {
    id: recipe.id,
    wing: recipe.wing,
    num: recipe.num,
    name: recipe.name,
    treasure: { name: recipe.treasure, room: treasureRoom },
    cols,
    rows,
    grid,
    bells: loop.moves,
    loop: loop.kind,
    period: recipe.period ?? 9,
    entry,
    exit,
    marbles: recipe.marbles ?? 3,
    par: recipe.par ?? 40 + slots * 10,
    guards,
    seed: recipe.seed,
  };
}
