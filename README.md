# tideglass-cartographer-20261212

## Tideglass Cartographer — a maze you chart as you walk

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/freysiatiara/tideglass-cartographer-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/freysiatiara/tideglass-cartographer-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

Entry for the make.fun bounty **Make the best maze game**:
https://make.fun/bounty/best-maze-game-20261212-1200

![Tideglass Cartographer mid-run: gold ink trail, coral tide-gates, EXIT spiral, and the chart filling in](screenshots/1-cover.jpg)

## The game

You are a brass compass walking a labyrinth of glowing tide-glass laid over a
star chart. Every corridor you walk is inked in gold, and the chart at the
side fills in as you go — the map you finish with is the map you made.

- **Three charts** that grow and harden: Shallows of Vey (15×11), The Glass
  Reef (21×14), The Deep Chart (27×17), each with its own glass palette.
- **Coral tide-gates**: loop passages that swap open/shut on a tide clock
  shown in the HUD. A shortcut is only a shortcut while the tide is with you,
  and the tide turns faster on later charts.
- **Compass stars** hide in dead ends: +250 each, but the clock never stops,
  so every detour is a priced decision.
- **Timed and counted runs**: time, steps, stars, and charted percentage in
  the HUD; score and grade (S/A/B/C) on the finish banner.
- **Hint route** inks the way out in white dashes for +5 seconds of clock.
- Procedural WebAudio: glass steps, star chimes, tide washes, finish fanfare.
  No network, no assets, no build step — static files under `game/`.

## How to play

Open `game/index.html` in a desktop browser, or serve it:

```sh
node serve.ts   # then open http://localhost:8080
```

- Move: **WASD / arrow keys**, or **click a corridor** to walk the route there
- **H** hint route (+5s) · **R** restart chart · **M** sound on/off
- **1–3** jump between charts · **Enter** next chart after finishing

## Layout

- `game/` — the static game (`index.html`, `style.css`, `src/` modules split
  by job: maze generation, board rendering, minimap, input, sound, charts)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — four real renders of the game (cover, hint, deep chart, win)
- `shots.json` — the staging query behind each screenshot

Verify the hand-in locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed — see `LICENSE`.
