# BELLSHIFT — design

## The one rule
**Every bell, one room of the house slides into the empty shaft, carrying its guards, its cover and you.**

Bellwether Hall is a puzzle-box manor: its rooms are tiles in a sliding puzzle, moved by a clockwork in the
cellar. A bell tolls on a fixed, learnable cycle; at each bell the room named on the bell board slides one
slot into the empty shaft. Doorways connect only where two rooms' doors meet, so every slide opens some
routes, closes others and swings guards' sightlines onto new rooms. You can ride a room away from a guard,
wait for the room you need to arrive, or pull a bell-rope to ring the next slide early (loud).

## Story frame
- **World:** Bellwether Hall, the house of the puzzlewright Augusta Quillon. Four floors (wings), each a
  sliding puzzle of named rooms (Parlour, Riddle Library, Orangery, Clock Room ...).
- **You:** Latch, a burglar who steals one named treasure per heist and leaves by a gate in the outer wall.
- **The household:** footmen (lantern patrols), porters (still sentries that sweep their gaze), hounds
  (short sight, sharp ears, fast) and bell-wardens (ring the house bell when they raise the alarm: the
  house shuffles and the bell runs faster).
- Every guard has a name; every room has a name plate; every treasure has a name.

## Readable at a glance
- Floors are calmed (pattern contrast halved) so guards, cones and lamplight stand out on them, and
  each room's floor takes the hue of its own colour (the Music Room plum, the Scullery brick, the Map
  Room slate), so the tiles of the puzzle tell apart at a glance under the night.
- The frame around the house (bars, panels, cards) is dark ink with brass trim, so the warm lamplight
  and the mint cover on the map are the brightest things on screen.
- Everything that keeps you out of sight wears mint: a rim on low furniture you can sneak behind, a
  rim and an [E] badge on the wardrobes, clocks and curtains you can hide in.
- Cones are see-through fans with a sharp rim, the arc at the end of the guard's sight drawn too:
  pale cyan while he walks his round (never mistaken for the warm lamplight), orange when he is wary,
  red at the alarm. Low furniture throws a dark notch into a fan, the shadow a crouching thief hides in.
- The house alert lights only the step the house is at now; the steps already passed keep a rim.
- Every room has a lamp or at least a wall sconce: each burns with a bright core in a soft warm pool
  that fades out just past the edge of "seen", so where you would be seen and where the dark keeps
  you is drawn on the floor, not just told in the key.
- A room mid-slide leaves a dashed ghost of its slot, streaks behind it and chevrons ahead, labelled
  with who is riding; the next slide is an arrow with the seconds left.
- The camera follows you close, about three rooms across, so guards, cones and cover are big; Z (or
  the mouse wheel) comes in to a close-up of about two rooms, or out to the whole house to plan the
  bells, and the bell board's miniature always shows the whole puzzle. The
  treasure, then the exit, are pointed at from the map's edge when they are out of view.
- When low furniture saves you, the guard's line of sight is drawn from his eyes, dashed, and stops at
  a mint shield in front of you with a spark: you can see what the pew or the table blocked.
- Hiding flashes HIDDEN! on a mint slab, the twin of the red ALARM BELL! slab: the two big moments
  read the same way, safe and lost.
- Labels never sit on one another: the people hold their places first (a room plate steps aside for
  a guard standing in its corner), then room plates, your tag, the guards'; each takes the nearest
  free place. A guard you cannot see is named by his footsteps ("STEPS · WENDLE").
- Panels never cover the house. In the whole-house view a wide house gets one panel on the right; a
  square house gets the bell board and the watch on its left and the key to the floor on its right.

## Why 2D top-down
The judge reads a shrunk screenshot: a flat top-down plan shows the whole puzzle grid, every vision cone,
every route and the moving room at once, at any size. 3D would hide rooms behind walls and shrink the cones.
Polish comes from painted procedural textures (parquet, marble, carpet, terracotta), soft lamp light,
drop shadows under furniture and under the sliding room, and brass plates on every room.

## Systems (each visible in the HUD or as a named file)
- Sliding rooms + bell schedule board (next slides, countdown, the whole cycle).
- Vision cones cast through the tile grid and cut by walls and tall furniture; low cover hides you only
  while you sneak; darkness shortens what a guard can see.
- Lamps and shadow: lit floor is bright, dark floor is safe ground; footmen carry lanterns.
- Footsteps: your steps ring by floor (carpet quiet, wood medium, marble loud); guards' steps ring too,
  through walls, so you can tell where they are.
- Detection: suspicion climbs per guard (?), they investigate, search, give up; at 100 they raise the
  alarm (!). A near miss (suspicion high, then lost) is flagged, says how you got away (the bell shut
  the doors, you ducked behind cover, slipped into the dark, hid) and raises the house alert a notch.
  The side panel explains the ladder: STILL, STIRRING, SEARCHING, ALARM BELL, with the current one lit.
- What a guard is doing is drawn: a searching guard walks a dotted line to the CLINK he heard, or to a
  ghost of you where he last saw you, so a lure or a step aside is a plan you can watch work.
- The alarm is heard: a bell-warden's house bell carries through every wall, a footman shouts, a hound
  barks, and guards in earshot come running while the bell hurries the slides.
- Tools: marbles (click to throw: clatter lures a guard), bell-ropes (ring the next slide now), hiding
  spots (wardrobes, clocks), lamps you can snuff.
- Checkpoint when the treasure is taken; restart any time; results with time, alarms, near misses, loot
  and a rating.
- Synthesised sound: footsteps, clock tick, bell, slide rumble, marble clatter, alarm, near miss.

## Campaign
4 wings x 8 heists = 32 levels, each with its own grid, bell cycle, rooms, guards and treasure. A level
check (tools/check-levels.mjs) proves for every level that the treasure and the exit can be reached as the
house turns through its cycle.

## Source layout
game/src/ is split by job: world/ (the house, the bell, doors, tiles, light), guards/ (cone, suspicion,
patrols, hearing, types), player/ (movement, footsteps, hiding), items/, levels/, render/, fx/, audio/,
ui/, core/, shots/.
