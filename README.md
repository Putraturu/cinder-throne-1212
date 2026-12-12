# Cinder Throne

Cinder Throne is an original desktop-browser roguelike deckbuilder built with plain HTML5 canvas and ES modules (no libraries, no runtime network). You climb an ashen path of rooms, fight enemies with a growing deck, and defeat the Soot Lord to claim the Cinder Throne.

## How to Play

- **Goal:** Survive room-by-room combats, improve your deck, and defeat the boss at the top of the map.
- **Run flow:** Choose a room on the map -> resolve it -> collect rewards/rest -> continue until victory or defeat.

### Controls

- **Mouse:** Click cards to play them, click enemies to target, click buttons/nodes.
- **1-5:** Play the corresponding card from your hand.
- **E:** End turn.
- **Enter:** Start a run from the title screen / restart after victory or defeat.

### Combat

- Each turn you draw cards and gain energy.
- Cards cost energy (shown on the card). Play attack/skill cards to damage enemies, gain block, apply status effects, or draw.
- Enemies show an **intent** icon and value above them (attack/defend/buff/debuff) so you can plan.
- End your turn after playing cards; enemies act, then a new turn begins.
- Win by reducing all enemy HP to 0. Lose if your HP reaches 0.

### Rooms & Progression

- **Combat:** Fight enemies, then pick 1 of 3 reward cards (or skip).
- **Elite:** Harder fight with better reward.
- **Rest:** Heal a portion of HP or upgrade a card.
- **Treasure:** Gain a boon (heal or gold).
- **Boss:** Final battle. Winning ends the run with a victory screen and stats.

## Features

- Original dark ember/ash visual theme (charcoal panels, molten accents, vector glyphs).
- Deckbuilder core loop: draw pile, discard pile, hand, energy, card play.
- Visible enemy intents (attack/defend/buff/debuff) with values.
- Node-based room map with combat/elite/rest/treasure/boss rooms.
- Card effects including strike/block plus ember, iron ward, hex, and channel-style effects.
- Damage popups, hit flashes, and screen shake feedback.
- Deterministic seeded runs (`?seed=7`) and scripted screenshot states (`?shot=title|combat|map|boss`).

## Project Structure

```text
game/
  index.html          # Canvas bootstrap and module entry
  src/
    main.js           # Game state machine, loop, input wiring, rendering orchestration
    rng.js            # Seeded mulberry32 RNG utilities (deterministic)
    cards.js          # Card definitions, starter deck, rewards, upgrades
    deck.js           # Draw/discard/exhaust pile operations
    combat.js         # Combat flow, turn rules, card resolution, rewards/end states
    enemies.js        # Enemy definitions, intents, encounter selection
    map.js            # Procedural node-map generation and navigation rules
    render.js         # Core canvas drawing (background, cards, enemies, HUD pieces)
    render_map.js     # Map screen rendering
    ui.js             # Reward/rest/treasure/overlay UI screens
    input.js          # Mouse/keyboard/touch input mapping
    demo.js           # Deterministic demo-shot setup for screenshots
    shots.js          # Named shot scripts/states for screenshot scenes

screenshots/          # 1280x480 JPG renders used by the dossier
main.ts               # Packages game/ + screenshots/ and writes dossier.json
vendor/makefun-game.ts # Vendored dossier builder (unchanged)
serve.ts              # Tiny local static server for game/
```

## Run Locally

```sh
node serve.ts --port 8923
# open http://127.0.0.1:8923/index.html
```

## Build Output Package

```sh
MAKEFUN_OUTPUT_DIR=/tmp/rlout node main.ts
```

This copies `game/` and `screenshots/` into the output directory and writes `dossier.json`.
