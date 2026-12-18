// One plain sentence along the bottom of the house for what is happening right now, the way a heist
// is told: the alarm and what it sets off, the near miss and how you got away (and that his suspicion
// drains while he cannot see you), a guard walking to your marble, you hidden, you riding a room, the
// next bell. In the first seconds of a heist it reads the heist's tip instead.

import { FONT_SANS } from '../render/textStyle.js';
import { WARN_SECONDS, nextBellLetter } from '../world/bellSchedule.js';
import { planSlide } from '../world/slidingHouse.js';
import { tipFor } from '../levels/heistTips.js';

const NEAR_MISS_STORY = {
  doors: (n, p) => `The bell shut the doors on ${n} at ${p}%: he lost you, and his suspicion drains while he cannot see you.`,
  slid: (n, p) => `The room slid you out of ${n}'s sight at ${p}%: out of sight, his suspicion drains away.`,
  cover: (n, p) => `You ducked behind cover at ${p}%: ${n} lost you, and his suspicion drains while he cannot see you.`,
  dark: (n, p) => `You slipped into the dark at ${p}%: ${n} lost you, and his suspicion drains while he cannot see you.`,
  hid: (n, p) => `You hid at ${p}%, just in time: ${n} lost you, and his suspicion drains while he cannot see you.`,
  sight: (n, p) => `You broke ${n}'s line of sight at ${p}%: out of sight, his suspicion drains away.`,
};

function roomName(state, index) {
  return state.house.rooms[index]?.bp.name ?? 'a room';
}

/** The sentence for this moment. */
export function narrate(state) {
  const thief = state.player;
  const alarm = state.lastAlarm;
  if (alarm && state.time - alarm.t < 4) {
    return alarm.rings
      ? `${alarm.name} rang the house bell: every guard in earshot is coming and the rooms shuffle faster. Break his line of sight.`
      : `${alarm.name} raised the alarm and the guards nearby are coming. Break his line of sight and hide.`;
  }
  const near = state.lastNearMiss;
  if (near && state.time - near.t < 3.5) return (NEAR_MISS_STORY[near.why] ?? NEAR_MISS_STORY.sight)(near.name, near.pct);
  const lured = state.guards.find((g) => g.state === 'investigate' && g.heardLast && g.heardKind === 'clink');
  if (lured) {
    return thief.hiding
      ? `${lured.name} heard your marble and is walking over to look. Stay in the ${thief.hiding.prop} until he passes.`
      : `${lured.name} heard your marble and is walking over to look. Slip past while his back is turned.`;
  }
  if (thief.hiding) return `Hidden in the ${thief.hiding.prop}: no gaze finds you here unless a guard saw you climb in.`;
  const looking = state.guards.find((g) => g.state === 'investigate' && !g.heardLast);
  if (looking) return `${looking.name} saw something and walks to where he last saw you. Do not be there.`;
  if (state.house.moving && thief.riding) return `The ${roomName(state, state.house.moving.room)} is sliding into the shaft with you inside: you ride where you cannot walk.`;
  if (state.time < 12) {
    const tip = tipFor(state.level);
    if (tip) return tip;
  }
  const plan = state.house.moving ? null : planSlide(state.house, nextBellLetter(state.bell));
  if (plan && state.bell.timer <= WARN_SECONDS) return `The bell rings in ${Math.max(0, state.bell.timer).toFixed(1)}s: the ${roomName(state, plan.room)} slides ${plan.arrow}. Stand inside it to ride.`;
  if (thief.hasTreasure) return `${state.level.treasure.name[0].toUpperCase()}${state.level.treasure.name.slice(1)} is yours. Now reach the exit gate unseen.`;
  if (plan) return `Next bell in ${Math.ceil(state.bell.timer)}s: the ${roomName(state, plan.room)} slides ${plan.arrow}. Steal ${state.level.treasure.name}.`;
  return `Steal ${state.level.treasure.name} and leave by the exit gate unseen.`;
}

export function paintNarration(ctx, L, state) {
  if (state.status === 'escaped') return;
  const text = narrate(state);
  if (!text) return;
  let size = 15;
  ctx.font = `700 ${size}px ${FONT_SANS}`;
  while (size > 11 && ctx.measureText(text).width > L.map.w - 70) {
    size -= 1;
    ctx.font = `700 ${size}px ${FONT_SANS}`;
  }
  const w = ctx.measureText(text).width + 34;
  const h = size + 14;
  const x = L.map.x + (L.map.w - w) / 2;
  const y = L.map.y + L.map.h - h - 10;
  ctx.fillStyle = 'rgba(24,16,12,0.92)';
  ctx.strokeStyle = 'rgba(232,196,106,0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffeac0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
}
