# NEON VOID — 12 waves, 8 enemy types, 5 power-ups, 3 lives, 1 high-score chase

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/KazellaZenia/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/KazellaZenia/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A lone starfighter defends a collapsing star-gate in a neon void. Enemies spawn from the edges in 12 escalating waves and dive for the gate at the centre of the screen — anything that reaches it drains gate integrity, and at 0% the run is over. Chained kills inside a 2-second window raise a combo multiplier up to x8; killed enemies drop 5 power-ups (Rapid Fire, Spread Shot, Shield, Magnet, Nova Bomb); 3 lives, a dash with brief invulnerability, and a best-score chase that persists between runs.

8 enemy types, each a distinct silhouette and colour: Drifter, Dart, Weaver, Splitter (splits into 2 minis), Shielded (3 hits), Spinner (fires slow orbs), Bomber (proximity fuse, telegraphed blink), and the Warden — a 20 HP mini-boss with radial bursts on waves 6 and 12. Synthesized WebAudio sound effects only, no audio files; no network requests; runs from static files in a desktop browser.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — WASD/arrows move, mouse aims, click or Space fires, Shift dashes, P pauses, M mutes, R retries after game over. Screenshot states: `?shot=start|mid|boss|over&seed=1`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
