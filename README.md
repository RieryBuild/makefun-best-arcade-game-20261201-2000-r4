# PAPER SKY — a paper plane arcade

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/RieryBuild/makefun-best-arcade-game-20261201-2000-r4/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/RieryBuild/makefun-best-arcade-game-20261201-2000-r4/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

PAPER SKY is a 2D canvas arcade game in a bright dawn sky: you are a paper plane gliding through it. Steer with the mouse or arrow keys — the plane has momentum and gravity, so dives build speed and climbs bleed it. Fly through the golden rings to score (consecutive rings build a combo multiplier, capped at 8x), collect the yellow stars that float near the storm clouds, and ride the updrafts for lift. Dodge the dark storm clouds and the birds — one hit costs a paper plane, and you have 3. Wind gusts push you sideways (the streaks show them half a second before the force hits, so every death feels fair). Each wave is a set of rings to clear; later waves are faster with smaller rings, denser clouds and stronger wind. Every 5th wave a STORM FRONT rolls in — a wall of storm cloud with one gap, marked by pulsing arrows — fly through it, then through the big golden ring. Power-ups: Tailwind (2x score), Magnet (stars fly to you), Shield (one free hit), Slow-Mo. Score at the top, 3 lives in the corner, WAVE number, and a game over that shows the final score, rings flown, stars, and best combo.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — the game plays offline in desktop Chrome, no network requests, no build step. Or open `game/index.html` from any static server.

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
