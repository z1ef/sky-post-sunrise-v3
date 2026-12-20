# SKYPOST: SUNRISE RUN — fly the dawn mail home

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/z1ef/sky-post-sunrise-v3/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/z1ef/sky-post-sunrise-v3/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

A dawn mail plane over a living coast: sea and shoreline to the west, a
snaking river, patchwork fields, villages with lit windows and a church
spire, pine ridges, storm towers with rain shafts — and the home runway
waiting at the end with threshold bars, edge lights, PAPI glide lights
and approach barrettes. Four missions (Ring Run, Parcel Post, Storm
Line, Dawn Dash) fly the same seeded coast with different goals.

The twist is in the scales: **every parcel you drop makes her climb**.
Mass is handling — each drop raises the climb rate, tightens the turn
and lowers the stall speed, and the HUD mass readout shows the plane
you are actually flying change under you. Storm cells shake the frame
and chew the hull; an empty tank means gliding for the nearest field.
Combos reward clean flying, and fuel, hull and time to spare all pay
at the debrief.

## How to play

- **W / S** or **↑ / ↓** — pitch (climb and dive)
- **A / D** or **← / →** — bank and turn
- **SHIFT / CTRL** — throttle up and down
- **SPACE** — drop a parcel (watch the chute drift)
- **B** — boost (burns fuel, builds heat)
- **Hold mouse / drag touch** — steer toward the pointer
- **P** — pause · **M** — mute

On the title screen, ↑↓ picks a row and ←→ changes it: mission,
airframe (Skylark, Heron, Kestrel) and route seed — every combination
is a real generator input, seeded so a route flies identically for
every pilot.

Scoring: a ring threaded dead-centre is a bullseye (500), with 350 /
200 for wider passes; a parcel on the village ring pays the same way.
Combos multiply clean streaks up to ×4. Landing on the home strip,
spare fuel, an intact hull and beating the sunrise clock all add bonus
points. Heavy she wallows and stalls early; light she dances but has
fewer parcels to spare.

## Run it

The game is plain static files with no build step and no network
requests: serve the `game/` folder with any static server and open
`index.html`. This repository also carries a small preview server:

```sh
node serve.ts
```

then open the local address it prints. `main.ts` hands the game in: it
copies `game/` and `screenshots/` to the output directory and writes
the dossier the judge reads.

## Layout

- `game/src/world.js` — the seeded dawn coast: sea, river, fields, villages, rings, storm cells, runway
- `game/src/aircraft.js` — the flight model: throttle, pitch, bank, stall, boost, mass-is-handling
- `game/src/missions.js` — four mission kinds, combo scoring and the debrief bonuses
- `game/src/render.js` — the chase-view projector: terrain, runway, rings, storms, the mail plane
- `game/src/hud.js` — instruments, mission card, route strip, title and debrief screens
- `game/src/input.js` — keyboard, mouse and touch in one plain state object
- `game/src/audio.js` — synthesized engine, wind, chimes and thunder (WebAudio, no assets)
- `game/src/main.js` — the sortie loop, parcel physics, ring judging and screenshot staging

MIT licensed. Original code, art and sound; no libraries, no external
assets.

---

<sub>Entered on [make.fun](https://make.fun/?ref=3p1xdg1h&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
