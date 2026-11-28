# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/mihawnk-nft/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/mihawnk-nft/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

![make.fun](https://img.shields.io/badge/make.fun-bounty-blue)
![game](https://img.shields.io/badge/game-bedtime%20puzzle-green)
![license](https://img.shields.io/badge/license-MIT-lightgrey)

A complete, original bedtime puzzle game for the make.fun bounty
**"Lullock: the bedtime puzzle that dims you to sleep"**
(`u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95`).

One slow session, no score, no timer, no fail state, no fast action:

- **One rotating puzzle** — a moon dial carries six soft shards. Turn it slowly
  (← → / A D, or drag) until each shard drifts into its home notch on the outer
  ring. A shard settles with a soft chime and stays home, glowing.
- **It dims and quiets as you go** — with every shard that settles, the night
  deepens and the low hum fades, smoothly, never in a jump. The stars come out
  as the room darkens.
- **It ends on a breath** — when all six shards are home, a slow circle breathes
  with you: three breaths in and out, then "Sleep well."

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). No network, no build step — every file the game loads
lives under `game/`. Sound is generated with WebAudio; nothing is downloaded.

| Key | Action |
| --- | ------ |
| `←` / `→` or `A` / `D` | Turn the dial slowly |
| drag | Turn the dial directly |
| `Space` / `Enter` or click | Begin (or play again after the close) |
| `M` | Mute / unmute the hum |

## Files

```
game/index.html        the page: one canvas, one module script
game/src/config.js     every tuning number and colour
game/src/random.js     seeded random for the night sky
game/src/puzzle.js     the dial, the shards, the settling rules, the phases
game/src/dimness.js    how the light falls and the sound quiets
game/src/audio.js      WebAudio hum and settle chimes, generated, no files
game/src/input.js      keyboard + pointer drag
game/src/breathing.js  the closing breathing cue, in and out
game/src/render.js     drawing only: sky, moon, dial, veil, breath
game/src/shots.js      deterministic screenshot scenes (?shot=start|dim|breathe)
game/src/main.js       boot and the one loop
main.ts                hand-in program: copies game/ + screenshots/, writes dossier.json
```

## Screenshots

3 real renders of the game's own code in a browser
(`?shot=start|dim|breathe` poses in `shots.json`):

- `1-start.jpg` — the opening: bright, title, all six shards on the dial
- `2-dim.jpg` — mid-session: four shards home, the scene grown dim
- `3-breathe.jpg` — the close: the breathing circle, darkest light
