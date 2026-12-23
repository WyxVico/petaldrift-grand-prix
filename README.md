# Petaldrift Grand Prix — 8 tracks · 16 racers · 10 items · 50/100/150cc · cup championship + time trial

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/WyxVico/petaldrift-grand-prix/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/WyxVico/petaldrift-grand-prix/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

An original kart racer that plays offline in a desktop browser from static files.
Race 15 AI rivals over **8 themed tracks** (Meadow Loop, Harbor Sunset, Neon
Canyon, Snowcap Circuit, Volcano Ridge, Coral Coast, Aurora Tundra night ice,
Sakura Shrine), 3 laps each, in a full **cup championship** with points for all
16 places and a champion screen — or switch to **Time Trial**: solo 3 laps
against the clock, chasing a translucent ghost of your own best lap, with
per-track personal bests saved. Pick your engine class — **50cc** gentle,
**100cc** classic, **150cc** turbo — top speed and AI strength scale with it.

- **16 racers** on a starting grid, distinct colours, names and driving styles
- **10 comeback items** — Rocket Pepper boost, homing Comet Shell, Oil Slick,
  Bubble Shield, Petal Star, Magnet Ring, Triple Petals orbiting guards,
  Thunder Drum that shrinks every rival, **Frost Nova** that freezes the four
  karts ahead in ice blocks, and the **Golden Mushroom** with six seconds of
  pulsing boost — weighted by race position
- **Time Trial mode** (T on the title screen, Tab on track select): lap splits,
  best-lap ghost replay, Golden Mushroom start, saved personal bests
- **Drift mini-turbos**: hold Shift through a corner, release for boost;
  tire marks and drift sparks show your line
- Item boxes, boost pads, shortcuts, ice patches, lava cracks, wet sand,
  sakura petal carpets, offroad slowdown, wrong-way warning
- Dense themed scenery: windmill, lighthouse, neon crystals, snow lodge,
  erupting volcano, beach pier, aurora observatory with igloos and ice
  crystals, sakura shrine with torii gates and stone lanterns, grandstands,
  banner arches, cloud shadows, night aurora ribbons and falling petals
- Live standings with gaps and position arrows, minimap, lap counter,
  best-lap timing, item roulette ring, speedometer, podium results
- Countdown start, finish arch, confetti, WebAudio engine + effects (M to mute)

Controls: ↑/W drive · ←→/AD steer · ↓/S brake · Shift drift · Space item ·
P pause · T time trial · Tab switch mode · mouse/touch works too. Open
`game/index.html` via any static server (`node serve.ts`).

Source layout: `game/src/tracks.js` (circuits), `racers.js` (physics),
`items.js`, `ai.js`, `render.js`, `hud.js`, `audio.js`, `main.js` (game loop).
MIT licensed. Built for the make.fun kart racer bounty.
