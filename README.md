# NEON BASTION

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/queenxaz/best-arcade-game-20261201-2000-v2/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/queenxaz/best-arcade-game-20261201-2000-v2/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the make.fun **best-arcade-game-20261201-2000** bounty.
You are the last guardian of the Bastion: hostile swarms hunt the glowing core
at the centre of the arena. Shoot them down before they touch it, chain kills
into a combo, and draft an upgrade after every wave you clear.

## How to play

| Input | Action |
|---|---|
| WASD / Arrow keys | Move the guardian ship |
| Mouse | Aim |
| Hold click / Space | Fire |
| Shift | Dash (brief speed burst, 2.5s recharge) |
| 1 / 2 / 3 or click | Pick an upgrade card between waves |
| P / Esc | Pause |
| M | Mute |
| Enter / R | Start / restart |

## The rules, in ten seconds

- **Defend the core** — enemies spawn at the edges and beeline for the core.
  Every one that touches it costs core HP. Core at 0% ends the run.
- **Shoot them down** — kills score `enemy value × combo`. Chain kills within
  2.5s to raise the combo multiplier up to **x8**; taking a hit resets it.
- **Near misses pay** — skim an enemy without touching it for **+25**.
- **Shards** — kills drop shards worth `25 × combo`; a magnet coil upgrade
  pulls them in. Rare heart pickups repair 1 hull.
- **Draft upgrades** — clear a wave and pick 1 of 3: Twin Barrels, Piercing
  Rounds, Ricochet, Rapid Cycler, Heavy Rounds, Ion Thrusters, Magnet Coil,
  Core Plating, Overcharge, Aegis Ring.
- **Five enemy types, one boss** — drifters, charging dashers, splitting
  splitters, orb-shooting weavers, armoured tanks — and every 5th wave a
  **Dreadnought** that fires radial bursts and spawns minis.
- **Hull** — you have 3 hull hearts. Lose them all and the run ends; the
  game-over screen shows your final score, wave reached, best combo, kills
  and shot accuracy.

## Running it

No build step, no network. Serve `game/` with any static server and open
`index.html` in a desktop browser:

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

All art is drawn on canvas and all sound is synthesized live with WebAudio —
there are no external assets.

## Layout

- `game/index.html` — the page, a single canvas
- `game/src/main.js` — boot, frame loop, title / playing / upgrade / paused / game-over states
- `game/src/world.js` — entities, physics, collisions, scoring, upgrade pool
- `game/src/waves.js` — wave director: spawn plans and difficulty scaling
- `game/src/render.js` — canvas drawing: arena, entities, HUD, screens
- `game/src/audio.js` — WebAudio synth: sound effects and the music loop
- `game/src/input.js` — keyboard + mouse
- `game/src/scenes.js` — photogenic pre-seeded states for the screenshots
  (`?scene=title|action|frenzy|gameover`)
- `main.ts` — the make.fun hand-in program (Node 22): copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — real renders of the game's own code

## License

MIT — see `LICENSE`.
