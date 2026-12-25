# Gravelight

A haunted 2D side-view endless runner made with HTML, CSS, vanilla JavaScript, Canvas and Web Audio.
No frameworks, libraries, build tools or asset files. All art is drawn with code and all sound is generated with Web Audio.

## Goal

Run from the Hollow. Jump roots, spikes, gaps and falling trees. Slide under branches. Collect soul orbs and lanterns to widen your light and push the Hollow back.

## Controls

| Action | Keyboard | Phone |
|---|---|---|
| Jump | Space, Up, W | Swipe up |
| Slide | Down, S | Swipe down |
| Pause | P, Esc | Pause button |
| Hitboxes (debug) | H | — |

Volume is set only in **Settings** (0 to 100).

## Features

- Automatic running; speed rises from 220 to 420 world units/s.
- Jump buffering; swiping down mid-air fast-drops into a slide.
- Obstacles: roots, spikes, gaps, hanging branches, falling trees.
- Jump scares: falling tree (jump), dropping branch (slide), bursting ground spikes (jump). They stay hidden until 0.5s before arrival, then appear fast with a loud cue and shake. No warning text.
- Soul orbs (currency): each orb widens the glow slightly (max +100, fades after 3s). Every 10 orbs pushes the Hollow back by 0.1.
- Lanterns: extra light and a bigger push-back.
- Power-ups: Shield (absorbs one hit, not pits), Magnet (pulls orbs), Immortality (no damage, no falls; pits are covered with planks). HUD shows active timers.
- Injury: the first hit makes you injured (limp, hunched, torn outfit, thin wounds, red edge flash, pain sound) and the Hollow holds at closeness 0.6 or higher. 10s of clean running heals. A second hit while injured ends the run. Pits still end the run unless immortal.
- Darkness alpha never exceeds 0.7; obstacles remain readable without orbs or lanterns.
- Shop: outfits (Wanderer free, Gravedigger 150, Crimson 300, Spectre 600; cosmetic only, same hitbox) and temporary upgrades for Shield, Magnet and Immortality (Lv1 +30% for 100 coins, Lv2 +60% for 220 coins; each lasts 5 runs, buying resets to 5, levels do not stack).
- Settings: volume slider and Reset Progress (custom dialog; Cancel focused by default; deletes coins, outfits, upgrades and high scores, keeps volume).
- Screens: animated menu, Shop, Settings, Help, High Score (top 5), Pause, Game Over.
- Auto-pause when the tab is hidden. Sound starts after the first tap or key press.

## Save data

Stored in `localStorage` through `js/core/storage.js`, wrapped in try/catch with safe defaults:

- `gravelight.scores`: top 5 scores
- `gravelight.profile`: coins, owned outfits, equipped outfit, upgrades, volume
- `gravelight.muted`: legacy key, migrated to volume 0/80 on first load

## Run locally

Open the folder in VS Code and start Live Server on `index.html`.

## Project structure

```
gravelight/
├── index.html            # canvas, HUD and menu screens
├── README.md
├── css/
│   └── style.css         # layout and menu styling
└── js/
    ├── main.js           # game modes, update and render
    ├── config.js         # tuning values
    ├── audio/
    │   └── sound.js      # generated sounds
    ├── core/
    │   ├── canvas.js     # screen scaling
    │   ├── input.js      # keyboard and swipes
    │   ├── loop.js       # fixed-timestep game loop
    │   └── storage.js    # saved data
    ├── entities/
    │   ├── monster.js    # the Hollow
    │   └── player.js     # the runner
    ├── render/
    │   ├── background.js # scenery
    │   └── effects.js    # darkness and screen shake
    ├── ui/
    │   └── screens.js    # menu screens
    └── world/
        ├── chunks.js     # obstacle types and path pieces
        ├── collision.js  # hit and fall checks
        ├── events.js     # haunted events
        ├── items.js      # orbs and pickups
        ├── path.js       # spawning and drawing obstacles
        └── shopData.js   # shop items and prices
```