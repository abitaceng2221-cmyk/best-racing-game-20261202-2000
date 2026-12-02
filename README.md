# Coral Cay Grand Prix

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![Rank](https://make.fun/badge/best-racing-game-20261202-2000/abitaceng2221-cmyk/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![Reward](https://make.fun/badge/best-racing-game-20261202-2000/abitaceng2221-cmyk/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

Entry for the make.fun bounty [Make the best racing game](https://make.fun/bounty/best-racing-game-20261202-2000).

A tiny island grand prix in the browser. Four cars, three laps, one
lagoon circuit you can see all at once: a long harbour straight past the
grandstand, a fast sweep up the east shore, a climb by the lighthouse,
esses over the lagoon, and a tight hairpin on the west beach where sand
punishes anyone who brakes too late.

You start third on the grid against Nia, Bruno and Sable. They pick
their own lines, brake for corners, overtake each other, and a gentle
rubber band keeps the field close so the last lap still matters. The
chequered finish line under the start gantry starts and ends every lap;
the HUD shows your lap, position, race clock, best lap, live standings
and a speedometer in km/h.

## How to play

Serve the `game/` folder with any static file server and open
`index.html` in desktop Chrome. It plays fully offline — no network
requests, no libraries, all art and sound generated in code.

- **WASD / arrow keys** — accelerate, brake/reverse, steer
- **SPACE** — handbrake drift (watch the skid marks)
- **Mouse** — click START RACE; hold the button on the track to steer
  toward the pointer and accelerate
- **ENTER** — start / race again
- **P** — pause, **R** — instant restart, **M** — mute

Off the asphalt, grass and sand drag hard, so cutting corners loses
time. Kerbs are safe. Wrong-way driving is called out on screen.

## Layout

- `game/index.html` — the page and canvas
- `game/src/track.js` — the Coral Cay circuit geometry and grid
- `game/src/car.js` — arcade car physics with drift and contact
- `game/src/ai.js` — rival drivers: racing lines, braking, overtaking
- `game/src/input.js` — keyboard and mouse driving
- `game/src/audio.js` — synthesized engine, tyres, beeps and fanfare
- `game/src/render.js` — island, track, scenery and cars, all canvas
- `game/src/hud.js` — lap counter, standings, speedometer, results
- `game/src/shots.js` — `?shot=` staging for the screenshots
- `game/src/game.js` — race direction: states, laps, timing, loop
- `screenshots/` — four renders of the game itself
- `main.ts` — hands `game/` and `screenshots/` in and writes the dossier
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
