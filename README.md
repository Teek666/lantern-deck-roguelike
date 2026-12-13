# 🏮 Lantern Deck — The Drowned Stair

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/rank/Teek666/lantern-deck-roguelike.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/reward/Teek666/lantern-deck-roguelike.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A complete roguelike deckbuilder in the browser. The tower flooded, the lamps
went out, and something down there is snuffing the rest. You are **Teek**, a
yellow frog lamplighter in a flat cap, climbing a drowned stair-tower with a
deck of lantern, oil, chalk and thread cards — through marsh spirits, elites,
peddlers and strange shrines — to relight the top, or join the dark.

![Cover](screenshots/1-cover.jpg)
![Combat](screenshots/2-combat.jpg)
![Map](screenshots/3-map.jpg)
![Reward](screenshots/4-reward.jpg)

## What's in a run

- **Branching map, 12 floors** — battles, elites, rests (heal or upgrade a
  card), a shop (cards, relics, potions, card removal), story events with real
  choices, treasure, and a phased boss at the top. Walked paths stay lit.
- **Readable turn-based combat** — 3 Energy, draw 5, draw/discard/exhaust
  piles with deck view, and an **intent badge** above every enemy showing
  exactly what it will do next (attack damage, defend, buff, hex, or a huge
  charged hit you must block). Click a card then an enemy, or use keys
  `1`–`9`, `Enter`/`Space` to end turn, `Esc` to cancel.
- **32 cards** across starter/common/uncommon/rare, costs 0–3: multi-hit,
  AoE, Block, draw, Energy, Burn over time, Weak, Vulnerable, Strength,
  Retain, Exhaust, healing, Powers, and combos (bonus vs Burning enemies,
  damage per card played this turn). Every card has an upgraded `+` form.
- **12 enemy types** with distinct intent patterns, 3 elites that drop relic
  choices, and **the Warden**: he summons help at 66% HP and enrages at 33%.
- **12 relics** with permanent powers and **6 potions** in two belt slots.
- **Rewards** after every battle: gold plus 1-of-3 card choice (or skip).
  Victory and death screens with run stats, restart with a new seed.
- **Seeded & saveable** — `?seed=your-word` replays the same tower; runs
  auto-save between rooms (Continue on the cover).
- **All art is hand-drawn inline SVG**, all sound is WebAudio-synthesised
  (mutable), zero external assets, fonts or network requests.

## How to play

1. Pick a lit room on the map and climb. Elites and treasure grant relics;
   rests heal or upgrade; don't skip every card reward, but a lean deck wins.
2. In combat, read the intent badges first. Spend Energy on glowing cards,
   aim attacks at an enemy, keep Block up before big hits, stack Burn.
3. Beat the Warden on floor 12 to relight the stair.

## Run it

The game is plain static files — serve the `game/` folder with any static
server, e.g. from this directory:

```sh
node serve.ts        # then open the printed address
# or: python3 -m http.server -d game 8080
```

Screenshot scenes for the entry are built in: `?shot=cover|combat|map|reward`.

## Layout

```
game/index.html        entry page
game/css/style.css     deep-teal / lantern-amber theme, card fan, animations
game/js/rng.js         seeded RNG (mulberry32)
game/js/cards.js       32-card catalogue, reward rolls, upgrades
game/js/enemies.js     12 enemies, intent patterns, encounter tables
game/js/relics.js      12 relics, 6 potions
game/js/map.js         branching 12-floor tower generation
game/js/combat.js      combat state, damage rules, intents
game/js/audio.js       WebAudio sound effects, generated in code
game/js/render.js      inline-SVG frog & enemy art, card rendering
game/js/main.js        screens, run flow, combat driver, input, save/continue
main.ts                hands the entry in (copies game/ + screenshots/, writes dossier.json)
vendor/makefun-game.ts make.fun dossier library (kit copy)
screenshots/           4 entry screenshots, 1280×800
```

MIT licensed — see [LICENSE](LICENSE). Made by Teek for make.fun.
