[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg?ref=nct8f6hz)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/li123shengsheng-cyber/best-gardening-game-20261201-2200/rank.svg?ref=nct8f6hz)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/li123shengsheng-cyber/best-gardening-game-20261201-2200/reward.svg?ref=nct8f6hz)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Golden Hour Garden

A complete, original gardening game that plays offline in a desktop browser from its
own static files — no network requests, no libraries, all art drawn on canvas and all
sound synthesised with WebAudio.

You tend four garden beds through four seasons (28 days). Plant seeds, keep the soil
moist — moisture carries into the next day — spread compost to hurry a slow crop,
shoo the pests that move in overnight, and harvest when crops turn gold. Earn
**1200 coins** from harvests by the end of Winter to win the Harvest Festival. Rain
sometimes falls overnight and waters every bed for free.

## The choice that matters

Five original crops pay off on different schedules, and each has a favourite season
that sells for 50% more:

| Crop | Days | Seed | Sells | Loves |
| --- | --- | --- | --- | --- |
| Sunny Radish | 2 | 4¢ | 6¢ | Spring |
| Moon Carrot | 3 | 6¢ | 10¢ | Winter |
| Ruby Tomato | 4 | 10¢ | 16¢ | Summer |
| Star Sunflower | 5 | 12¢ | 20¢ | Summer |
| Golden Pumpkin | 6 | 15¢ | 28¢ | Autumn |

Fast radishes fund the garden early; slow pumpkins are the autumn showpiece. Winter
grows at half speed, so what you plant in Autumn decides the ending. Compost (8¢ a
bag) buys a slow crop one extra growth step overnight — worth it on pumpkins and
sunflowers, wasted on radishes.

## How to play

- **Mouse:** click a plot to plant / water / harvest / compost with the tool in hand;
  click a seed packet to pick it, **+ Buy** to buy more; click **End Day** to sleep.
- **Keyboard:** `1–5` pick a seed, `T` plant, `W` water, `H` harvest, `C` compost,
  `Space`/`E` end the day, `P` pause, `M` mute.
- **Rules:** a watered plot grows one step a day and stays moist; a dry plot stalls
  and wilts after 3 thirsty days; pests block growth until you click them away; rain
  waters every planted bed.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/index.html` — the page; `game/src/main.js` — boot and game loop
- `game/src/config.js` — crops, seasons, tuning; `game/src/world.js` — garden rules
- `game/src/render.js` — all canvas art; `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — synthesised WebAudio effects and melody
- `game/src/random.js` — seeded RNG; `game/src/shots.js` — screenshot scenes
- `main.ts` — the make.fun hand-in program; `vendor/makefun-game.ts` — kit library
- `screenshots/` — 1 title, 2 planting, 3 harvest, 4 victory (real renders, seed 1)

## License

MIT — see [LICENSE](LICENSE).
