# Petaldrift Grand Prix — 6 tracks · 12 racers · 8 items · 50/100/150cc · cup championship

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/WyxVico/petaldrift-grand-prix/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/WyxVico/petaldrift-grand-prix/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

An original kart racer that plays offline in a desktop browser from static files.
Race 11 AI rivals over **6 themed tracks** (Meadow Loop, Harbor Sunset, Neon
Canyon, Snowcap Circuit, Volcano Ridge, Coral Coast), 3 laps each, in a full
**cup championship** with points for all 12 places and a champion screen.
Pick your engine class — **50cc** gentle, **100cc** classic, **150cc** turbo —
top speed and AI strength scale with it.

- **12 racers** on a starting grid, distinct colours, names and driving styles
- **8 comeback items** — Rocket Pepper boost, homing Comet Shell, Oil Slick,
  Bubble Shield, Petal Star, Magnet Ring, Triple Petals orbiting guards and
  the Thunder Drum that shrinks every rival — weighted by race position
- **Drift mini-turbos**: hold Shift through a corner, release for boost;
  tire marks and drift sparks show your line
- Item boxes, boost pads, shortcuts, ice patches, lava cracks, wet sand,
  offroad slowdown, wrong-way warning
- Dense themed scenery: windmill, lighthouse, neon crystals, snow lodge,
  erupting volcano, beach pier, grandstands, banner arches, cloud shadows
- Live standings with gaps and position arrows, minimap, lap counter,
  best-lap timing, item roulette ring, speedometer, podium results
- Countdown start, finish arch, confetti, WebAudio engine + effects (M to mute)

Controls: ↑/W drive · ←→/AD steer · ↓/S brake · Shift drift · Space item ·
P pause · mouse/touch works too. Open `game/index.html` via any static server
(`node serve.ts`).

Source layout: `game/src/tracks.js` (circuits), `racers.js` (physics),
`items.js`, `ai.js`, `render.js`, `hud.js`, `audio.js`, `main.js` (game loop).
MIT licensed. Built for the make.fun kart racer bounty.
