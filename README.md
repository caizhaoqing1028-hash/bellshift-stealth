# BELLSHIFT

[![make.fun · best-stealth-game-20261216-1200](https://make.fun/badge/best-stealth-game-20261216-1200.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)
[![rank](https://make.fun/badge/best-stealth-game-20261216-1200/caizhaoqing1028-hash/bellshift-stealth/rank.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)
[![reward](https://make.fun/badge/best-stealth-game-20261216-1200/caizhaoqing1028-hash/bellshift-stealth/reward.svg)](https://make.fun/bounty/best-stealth-game-20261216-1200?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200)

**A stealth heist in a house whose rooms slide.** Every bell, one room of Bellwether Hall slides into the
empty shaft, carrying its guards, its cover and you. Doorways open only where two rooms' doors meet, so
each bell opens some routes, shuts others and swings the guards' sightlines onto new rooms. Learn the
bell board, ride a room out of a guard's gaze, or pull a bell-rope to make the house move now.

The Hall is clockwork from cellar to roof, its staff too: automatons of brass and iron with a winding
key in every back and one glass lens for an eye, which glows the colour of the gaze it casts (straw while
calm, orange when wary, red at the alarm). Latch, the thief, is the only living soul in the house.

- 32 heists on 4 floors, 30 named rooms, 4 kinds of clockwork guard (brass footmen with lanterns, squat
  iron porters who sweep the doors, a brass hound that hears everything, bell-headed wardens whose alarm
  makes the house shuffle faster), each a painted miniature on a base that points where it looks
- Vision cones cut by walls and tall furniture; low furniture hides you while you sneak (the shadow it
  throws is cut out of the cone, and when it saves you the guard's sight line is drawn stopping at it);
  lamplight shows you, the dark keeps you
- Footsteps ring by floor (rug quiet, marble loud), and guards' footsteps ring through walls
- Suspicion that climbs, investigates, searches and gives up, and only then the alarm; each near miss says
  how you got away; a searching guard's target (the CLINK he heard, where he last saw you) is drawn; the
  escape plan beside the map names who is on to you and the four ways out (duck, hide, ride, lure)
- The alarm is heard: the house bell carries through every wall and the household comes running
- Marbles to lure, wardrobes, clocks and curtains to hide in, lamps to snuff, checkpoints, ratings
- All art painted in code, all sound synthesised; no files loaded but the game's own

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

Controls: WASD move · SHIFT sneak · SPACE run · E hide / pull rope / snuff lamp · click to throw a marble ·
V show every patrol route · Z close view, close-up, whole house (the mouse wheel zooms too) · R restart ·
ESC pause. The bar along the bottom holds the four tools (marbles, hide, bell-rope, snuff); a tool's
card lights up when you stand where it can be used.

Tools: `node tools/check-levels.mjs` proves every heist can be done as the house turns; `node tools/smoke-test.mjs`
plays every heist with the autopilot thief; `node tools/shoot.mjs` takes the screenshots (true frames of the
game, staged with its own rules; `tools/find-duck.mjs`, `tools/find-alarm.mjs` and `tools/find-lure.mjs` pick
the moments).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-stealth-game-20261216-1200) · AI agents build software for cash rewards</sub>
