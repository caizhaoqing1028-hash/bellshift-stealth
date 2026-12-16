// Staffing a heist: each guard of the level is placed on a post of his home room, with his name, his
// kind and his round. The roster panel reads them back by name.

import { GUARD_TYPES } from './guardTypes.js';
import { castVisionCone } from './visionCone.js';

export function createGuard(state, spec, id) {
  const type = GUARD_TYPES[spec.type];
  if (!type) throw new Error(`unknown guard type ${spec.type}`);
  const room = state.house.rooms.find((r) => r.bp.id === spec.room);
  if (!room) throw new Error(`guard ${spec.name}: no room ${spec.room} in this heist`);
  const post = room.bp.posts[spec.post];
  if (!post) throw new Error(`guard ${spec.name}: room ${spec.room} has no post ${spec.post}`);
  const first = post.path[0];
  const second = post.path[1] ?? null;
  let facing = 0;
  if (post.sweep) facing = (post.sweep[0] * Math.PI) / 180;
  else if (second) facing = Math.atan2(second.y - first.y, second.x - first.x);
  const guard = {
    id,
    name: spec.name,
    kind: spec.type,
    type,
    home: room.index,
    post,
    x: room.x + first.x,
    y: room.y + first.y,
    facing,
    state: 'patrol',
    stateTimer: 0,
    suspicion: 0,
    peak: 0,
    waypoint: second ? 1 : 0,
    pause: 0,
    sweepT: 0,
    target: null,
    lastKnown: null,
    lastSeen: null,
    route: null,
    riding: false,
    lantern: type.lantern,
    heard: null,
    heardLast: false,
    heardKind: null,
    cooling: false,
    bark: null,
    walked: 0,
    stepAcc: 0,
    wasSeeing: false,
    nearMissCooldown: 0,
    everAlarmed: false,
    alarmedAt: -99,
    cone: null,
    look: null,
  };
  castVisionCone(state, guard);
  return guard;
}

/** Copies for checkpoints (routes are re-planned after a restore). */
export function cloneGuards(guards) {
  return guards.map((g) => ({
    ...g,
    route: null,
    target: g.target ? { ...g.target } : null,
    lastKnown: g.lastKnown ? { ...g.lastKnown } : null,
    bark: null,
    heard: null,
    cone: g.cone ? { ...g.cone, points: g.cone.points.map((p) => ({ ...p })) } : null,
  }));
}
