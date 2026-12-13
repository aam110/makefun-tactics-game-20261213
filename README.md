# Lanternfall Tactics — 5 Keepers, 4 Storm Maps, 9 Abilities

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/aam110/makefun-tactics-game-20261213/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/aam110/makefun-tactics-game-20261213/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A turn-based tactics game about lighthouse keepers holding the light against
the weather itself. Entry for the make.fun bounty
[Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600).

## The game

Five named keepers — Mara the Lanternwright, Tobin the Netcaster, Sella the
Tidecaller, Bram the Anchorhand and Pip the Signalrunner — defend four storm
maps (Breakwater Dawn, Gullroost Steps, Fogbell Causeway, Stormheart Spire)
against Gustlings, Hailshards, Brine Hulks and the Fogmother herself.

- **Grid tactics that read at a glance:** blue move range with step costs, red
  attack-range wash, white path preview, terrain that changes the plan —
  kelp and crates give cover, high rock extends range, lamp circles steady
  aim and mend wounds, shallows slow everyone down.
- **Every foe telegraphs its intent:** pink arrows name who each storm-foe
  will strike and for how much before you end your turn, and the side panel
  lists the whole storm phase in advance.
- **Forecasts that never lie:** the damage panel shows hit chance, damage,
  cover, high-ground and lamp bonuses, marks and lethal — the same numbers
  the resolver rolls against, and the log explains every miss.
- **Abilities that combine:** Kindle Mark feeds Sunflare, Haul-In drags foes
  out of cover into Bram's Chain Sweep, Surge Push slams foes into harbour
  walls, Rally Flags steady every keeper's aim. Nine abilities, each with a
  visible count.
- **A campaign that ends:** four maps, a beacon-hold objective, a boss who
  births Broodlings, medals for clean wins, and a results banner per map.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` statically).
Click a keeper, then a blue tile to move or a red foe to strike. Tab cycles
keepers, 1–2 arm abilities, arrow keys move the cursor, Enter confirms,
Space waits, E ends the turn, R restarts the map, N advances after a win,
M mutes the WebAudio bells and thunder. No network, no build step, no
libraries — all art is procedural canvas, all sound is oscillators.

## Layout

- `game/index.html` + `game/style.css` — the page shell.
- `game/src/data.js` — four maps, five keepers, four foe kinds.
- `game/src/engine.js` — movement, forecasts, abilities, intents, enemy AI.
- `game/src/render.js` — board, turn-order ribbon, HUD, callouts.
- `game/src/audio.js` — WebAudio sound effects.
- `game/src/main.js` — input, campaign flow, screenshot staging.
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with the vendored `vendor/makefun-game.ts`.

## License

MIT — see `LICENSE`.
