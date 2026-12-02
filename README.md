# sprout-hollow
Sprout Hollow is a complete 2D canvas gardening game: till soil, plant six crops, water with a limited can, pull weeds, shoo pests, and sell your harvest at the market stall across four changing seasons. Each season favours different crops, rain waters for free, and daily goals, fertiliser, compost and shop upgrades keep the garden growing toward the final Harvest Festival.
[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/jrdrwn/sprout-hollow/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/jrdrwn/sprout-hollow/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
## Run it
```sh
node serve.ts
```
---
<sub>Entered on [make.fun](https://make.fun/?ref=jrdrwn&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>

## Controls
- Move the gardener: arrow keys or WASD. Click anywhere to walk there.
- Space (or click a plot): context action — till, plant, water, harvest; weeds and pests are cleared first.
- 1–6: choose which seed to plant. Q: water the nearest plot. F: fertilise it.
- R: refill the watering can at the well. M: sell all harvest at the market stall.
- B: open the shop (seeds, bigger can, third bed, rich soil, scarecrow, fertiliser). C: turn compost into fertiliser. P / Esc: pause.

## Rules
- A day lasts 60 seconds; 16 days make four seasons (Spring, Summer, Autumn, Winter). Each season favours different crops and changes growth speed and the garden's look.
- Crops grow through five visible stages, but only while the soil is moist — water them, or let the rain do it for free.
- Weeds slow growth and pests nibble crops; pull and shoo them, or buy a scarecrow. A crop left ready for too long spoils — compost it.
- Finish the daily goal (e.g. harvest 5 carrots) for bonus coins. Spend coins in the shop, and reach the Harvest Festival after day 16 with the biggest score you can.
