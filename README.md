# EMBER CLASH — Rooftop Duel

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/brogsovereignx-dev/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/brogsovereignx-dev/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A complete, original two-player fighting game that runs offline in a desktop
browser from static files. Built for the make.fun bounty
**"Make the best two-player fighting game"** (29 November 2026).

## The game

**KORA the Ember Fox** (orange, quick, low) versus **VEX the Storm Heron**
(teal, tall, rangy) duel on a sunset rooftop, under a torii gate and paper
lanterns, embers drifting through the air.

- Two fighters on one screen, health bars, a 60-second timer, round pips,
  best of three rounds (first to 2), and a winner screen with rematch.
- Distinct moves with their own reach and recovery: **jab** (fast, short),
  **heavy** (slow, long, hard), and a **special** per fighter — Kora's
  *Ember Lunge* (a blazing dash) and Vex's *Gale Dive* (a leaping slam).
  Specials cost half a meter, earned by hitting and taking hits.
- **Block** (hold S / ↓) with chip damage, **jump**, **crouch**, hit-stop,
  hit sparks, damage numbers, combo counter, screen shake, and a slow-motion
  K.O. finish.
- Synthesized WebAudio sound effects and a quiet pentatonic music loop —
  no audio files, no network requests.
- Title screen with a live CPU-vs-CPU demo fight behind it; press **C** for
  a CPU opponent, **M** to mute, **P** to pause.

## Controls

| | Player 1 — KORA | Player 2 — VEX |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block / crouch | S | ↓ |
| Jab | F | , |
| Heavy | G | . |
| Special | H | / |

Enter or click confirms; the mouse starts the fight from the title screen.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/index.html` — the page; `game/src/` — the game, one job per file:
  `config.js` (constants + move data), `fighters.js` (the two fighters),
  `input.js` (keyboard + mouse), `audio.js` (synthesized sound),
  `combat.js` (hitboxes, damage, sparks), `world.js` (match state, rounds,
  CPU), `render.js` (stage, fighters, HUD), `shots.js` (screenshot scenes),
  `main.js` (boot + game loop).
- `main.ts` — the make.fun hand-in program (copies `game/` and
  `screenshots/` and writes `dossier.json`).
- `screenshots/` — real renders of the game's own code in a browser.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
