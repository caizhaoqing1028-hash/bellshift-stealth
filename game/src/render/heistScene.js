// One frame of a heist, painted in order: the house and its light, a slide under way, patrol routes,
// loot, lanterns, vision cones, the bell's next move, sound rings, where searching guards are headed,
// guards, the thief, then the labels that must stay readable on top, and finally the bars and the
// side panel around the house.

import { paintGateLabels, paintHouse, paintRoomNames } from './housePainter.js';
import { paintNextSlide, paintSlideUnderway } from './nextBellArrow.js';
import { paintCone } from './conePainter.js';
import { paintGuard, paintGuardLight, paintGuardTags, paintThief, paintThiefTag } from './actorPainter.js';
import { paintPatrolRoutes } from './routePainter.js';
import { paintPickups, paintTreasureLabel } from './lootPainter.js';
import { paintRouteReplay } from './routeReplay.js';
import { paintSoundRings } from '../fx/soundRings.js';
import { paintLastSeenLabels, paintLastSeenMarkers } from '../fx/lastSeenMarkers.js';
import { claimLabel, clearLabelBoard } from './labelBoard.js';
import { figureHeight, figureUnit } from './figurePainter.js';
import { paintOffscreenMarkers } from '../fx/offscreenMarkers.js';
import { paintCoverShield } from '../fx/coverShield.js';
import { paintHiddenFlash, paintInteractPrompts } from '../fx/interactPrompts.js';
import { paintBanners, paintNearMissMoment, paintRuleRibbon } from '../fx/nearMissBanner.js';
import { paintNarration } from '../ui/narrationLine.js';
import { paintTopBar } from '../ui/topBar.js';
import { paintSidePanel } from '../ui/sidePanel.js';
import { paintControlsBar } from '../ui/controlsBar.js';

/** Just the living house (no bars or panels): the title screen's backdrop. */
export function paintHouseAlive(ctx, L, state, time) {
  clearLabelBoard();
  paintHouse(ctx, L, state, time);
  paintSlideUnderway(ctx, L, state, time);
  paintPatrolRoutes(ctx, L, state, false);
  for (const guard of state.guards) paintGuardLight(ctx, L, guard, time);
  for (const guard of state.guards) paintCone(ctx, L, guard, state);
  paintNextSlide(ctx, L, state, time);
  paintSoundRings(ctx, L, state);
  for (const guard of [...state.guards].sort((a, b) => a.y - b.y)) paintGuard(ctx, L, guard, time);
  paintRoomNames(ctx, L, state);
  paintGateLabels(ctx, L, state);
}

export function paintHeistScene(ctx, L, state, time, view) {
  clearLabelBoard();
  // The people hold their places first, base to hat (a guard's ? or ! above him included): the room
  // plates step aside for them, and every label (a guard's steps, a CLINK, a callout) keeps clear of them too.
  const u = figureUnit(L.s);
  for (const body of state.status === 'escaped' ? state.guards : [state.player, ...state.guards]) {
    const tall = figureHeight(u, body.kind ?? 'thief') + u * 0.6;
    claimLabel({ x: L.ox + body.x * L.s - u * 0.62, y: L.oy + body.y * L.s - tall, w: u * 1.24, h: tall + u * 0.4 });
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(L.map.x, L.map.y, L.map.w, L.map.h);
  ctx.clip();
  paintHouse(ctx, L, state, time);
  paintSlideUnderway(ctx, L, state, time);
  paintPatrolRoutes(ctx, L, state, view.routes);
  if (state.status === 'escaped') paintRouteReplay(ctx, L, state);
  paintPickups(ctx, L, state, time);
  for (const guard of state.guards) paintGuardLight(ctx, L, guard, time);
  for (const guard of state.guards) paintCone(ctx, L, guard, state);
  paintNextSlide(ctx, L, state, time);
  paintSoundRings(ctx, L, state);
  paintLastSeenMarkers(ctx, L, state);
  // Room plates and gate names under the people, so a guard or the thief is never hidden by a name.
  paintRoomNames(ctx, L, state);
  paintGateLabels(ctx, L, state);
  // Figures nearer the bottom of the screen stand in front of those behind them.
  const figures = state.guards.map((guard) => ({ y: guard.y, paint: () => paintGuard(ctx, L, guard, time) }));
  figures.push({ y: state.player.y, paint: () => paintThief(ctx, L, state, time) });
  figures.sort((a, b) => a.y - b.y).forEach((f) => f.paint());
  paintCoverShield(ctx, L, state);
  // Labels last, each keeping clear of the ones before it: room plates, then you, then the guards.
  paintNearMissMoment(ctx, L, state);
  paintHiddenFlash(ctx, L, state);
  paintThiefTag(ctx, L, state);
  for (const guard of state.guards) paintGuardTags(ctx, L, guard, state);
  paintLastSeenLabels(ctx, L, state);
  paintTreasureLabel(ctx, L, state);
  paintInteractPrompts(ctx, L, state);
  paintOffscreenMarkers(ctx, L, state);
  paintBanners(ctx, L, state);
  paintNarration(ctx, L, state);
  ctx.restore();
  paintTopBar(ctx, L, state, time);
  paintRuleRibbon(ctx, L);
  paintSidePanel(ctx, L, state, time);
  paintControlsBar(ctx, L, state);
}
