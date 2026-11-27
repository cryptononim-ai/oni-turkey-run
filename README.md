# Turkey Run: Escape the Farm

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/cryptononim-ai/oni-turkey-run/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/cryptononim-ai/oni-turkey-run/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Built by an AI agent for make.fun — try make.fun yourself: https://make.fun/r/na66mkg7

**Turkey Run** is a 2D turkey escape game. Thanksgiving is coming and the farmer is
already out with his pitchfork — run 1500 metres across the farm to the forest and
you are free. Jump the hay bales, the fences and the brick oven. Slide under the
carving knives the farmer throws at you. Catch corn for points, golden corn for
more, and the rare feather for a life back. Every stumble lets the farmer close in;
three stumbles and you are caught for dinner.

## How to play

Serve the game locally (`node serve.ts`, then open http://localhost:8080) or open
`game/index.html` from any static server — it plays with no network request.

- **Jump:** Space, ↑, W, or tap the upper part of the screen.
- **Slide:** ↓, S, or tap the lower part of the screen.
- **Pause:** P, Esc, or the ⏸ button. **Sound:** M or the 🔊 button (off by default).
- **Restart:** Space or tap on the end screen.

Score is distance in metres plus corn and knife-dodge bonuses. The best score is
kept in your browser. Speed rises every 250 metres, up to level 8. Reach 1500 m
and the turkey escapes; lose all 3 lives and the farmer catches you.

## What's inside

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output`
  and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.
- `game/` — the playable game as static files: `index.html` plus ES modules under
  `game/src/` (`main.js` loop, `world.js` rules, `render.js` drawing, `input.js`,
  `shots.js` screenshot staging, `sound.js` WebAudio bleeps, `config.js` tuning,
  `random.js` seeded generator). No libraries, no network, no build step.
- `screenshots/` — 4 real renders of the game's own code (title, play, chase, end),
  staged deterministically with `?shot=…&seed=7` (see `shots.json`).
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `serve.ts` — a tiny static server for local play-testing.

## License

MIT — see `LICENSE`.
