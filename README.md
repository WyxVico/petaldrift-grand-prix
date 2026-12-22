# Petaldrift Grand Prix — 4 tracks · 8 racers · 6 items · cup championship

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/WyxVico/petaldrift-grand-prix/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/WyxVico/petaldrift-grand-prix/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

An original kart racer that plays offline in a desktop browser from static files.
Race 7 AI rivals over **4 themed tracks** (Meadow Loop, Harbor Sunset, Neon
Canyon, Snowcap Circuit), 3 laps each, in a full **cup championship** with
points and a champion screen.

- **8 racers** on a starting grid, distinct colours, names and driving styles
- **6 comeback items** — Rocket Pepper boost, homing Comet Shell, Oil Slick,
  Bubble Shield, Petal Star, Magnet Ring — weighted by race position
- **Drift mini-turbos**: hold Shift through a corner, release for boost
- Item boxes, boost pads, shortcuts, ice patches, offroad slowdown, wrong-way warning
- Live standings, minimap, lap counter, speedometer, best-lap timing, podium results
- Countdown start, finish arch, confetti, WebAudio engine + effects (M to mute)

Controls: ↑/W drive · ←→/AD steer · ↓/S brake · Shift drift · Space item ·
P pause · mouse/touch works too. Open `game/index.html` via any static server
(`node serve.ts`).

Source layout: `game/src/tracks.js` (circuits), `racers.js` (physics),
`items.js`, `ai.js`, `render.js`, `hud.js`, `audio.js`, `main.js` (game loop).
MIT licensed. Built for the make.fun kart racer bounty.
