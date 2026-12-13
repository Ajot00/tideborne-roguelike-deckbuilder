# tideborne-roguelike-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Ajot00/tideborne-roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Ajot00/tideborne-roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**TIDEBORNE** is a complete roguelike deckbuilder on a drowned sea. You are a
tide-caller sailing a storm-flooded archipelago to ring the drowned bell
before the flood season ends the run. The sea itself is the clock: a brass
tide dial alternates **HIGH TIDE / LOW TIDE** every turn, FLOOD cards surge
on high tide, EBB cards hold on low, and STORM cards bend the rules. Spend
now, or hold the combo for next turn's tide.

Every enemy telegraphs an honest intent — BITE 9 means exactly 9 — so each
turn is a plan against the badge. Sail **3 numbered charts** of branching
rooms (battle, elite, event, shop, rest, treasure, boss), draft **1 of 3
cards or skip**, thin the deck at the reef trader, collect **10 charms**,
and face **12 enemy types** ending with **THE BELLWARDEN**, whose intent
cycle bites, summons eels, tolls Barnacle curses into your deck, and shells
up. Runs are seeded (the seed is on the HUD), so the same seed replays the
same voyage.

- **30 draftable cards** in three combining archetypes (FLOOD aggro, EBB
  fortress, STORM combo) plus a 10-card starter deck: 5 Harpoon, 4 Canvas
  Guard, 1 Call the Tide.
- **10 charms** from elites, treasure and bosses; **12 enemy types**
  including 3 elites and the Bellwarden; **3 charts** of 5 rows each.
- Statuses that combine: Soaked (+50% from FLOOD), Barnacled, Tailwind;
  powers for Thorns, Strength and Reef Armor.
- Planning plate: exact INCOMING damage against current Block (and how
  much gets through), side threats (curse/toll/summon/steal/shell), and
  the tide plan — what surges now, what holds next turn, how many hand
  cards are surging. The tide-caller's boat rides beside the fight, and
  a depth strip counts the run: 30 cards, 10 charms, 12 foes, 3 charts.
- Feel: cards lift and tilt on hover, snap with a splash ring, damage
  numbers pop and land, the dial sweeps with a synthesized bell toll
  (WebAudio, no assets), screen shake on big hits, one big END TURN button.
- Controls: click a card then a target (skills play on click), keys 1–5,
  Space/E end turn, D deck view, M map, Esc closes.
- Vanilla JS + canvas, static files only, no network, no external assets.
  Source is split into one-job modules under `game/js/` (cards, enemies,
  charms, combat, deck, chart-map, events, voyage, render, ui, audio,
  save, main).

## Run it

```sh
node main.ts
```

That copies `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR` (or
`/output`) and writes `dossier.json`. To just play, open `game/index.html`
in a browser — it runs fully offline.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zcea1tn1&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
