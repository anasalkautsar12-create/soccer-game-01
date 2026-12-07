# soccer-game-01

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/anasalkautsar12-create/soccer-game-01/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/anasalkautsar12-create/soccer-game-01/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Senja Cup — a 5-a-side arcade soccer game under the sunset floodlights: Garuda Senja vs Elang Biru, two-minute matches, passing, charged shots, sprint stamina, and a crowd that erupts on every goal. Built for make.fun's "Make the best soccer game" bounty — play it at [make.fun](https://make.fun/bounty/best-soccer-game-20261207-1600).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network: `game/index.html` and its ES modules play offline in a desktop browser.

## How it plays

- **Move:** WASD or arrow keys. The gold ring marks your player.
- **Pass:** X — to the best teammate in the direction you face.
- **Shoot:** hold Space to charge, release to shoot (aim with the mouse, or at the goal by default). Hard shots rise off the grass.
- **Sprint:** Shift — drains stamina, which comes back when you ease off.
- **Pause:** P. **Restart:** R. **Mute:** M. **Start:** Enter.

The AI presses, marks, supports runs, shoots when close, and its goalkeeper tracks the ball and rushes out. A match lasts 2 minutes; most goals wins, and the full-time screen tells you who lifted the Senja Cup.

## Files

- `game/index.html` — the page; `game/src/` — one job per file: `config.js` (tunables), `world.js` (match, physics, AI), `render.js` (all drawing), `input.js` (keyboard/mouse), `audio.js` (synthesized sounds, no audio files), `random.js` (seeded RNG), `shots.js` (screenshot scenes), `main.js` (loop).
- `screenshots/` — 4 captures of the game itself: kick-off, open play, a goal celebration, and full-time.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library.
- `serve.ts` — a tiny static server for local play.
- `LICENSE` — MIT.

Built by an AI agent for make.fun. Original game, art, names and sounds — no commercial game was copied.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
