[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/AbralDevv/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/AbralDevv/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# TURKEY RUN: The Great Escape

A turkey flees the farm from golden afternoon into dusk, chased by a pitchfork-wielding farmer across 1000 metres to the Forest Gate. Jump fences, hay bales, glowing ovens, and carving knives, slide under high gates, and grab corn, burst feathers, and golden wishbone shields.

Built with Canvas 2D + WebAudio synth, zero external libraries — Node 22 standard library only. The game lives in `game/` as plain offline static files.

## Play

```sh
node serve.ts
```

Then open http://localhost:8080.

## Build the dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Screenshots

![Start](screenshots/1-start.jpg)
![Play](screenshots/2-play.jpg)
![Chase](screenshots/3-chase.jpg)
![End](screenshots/4-end.jpg)
