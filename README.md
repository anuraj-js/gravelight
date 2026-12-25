# Gravelight

> A haunted 2D side-view endless runner. Outrun the Hollow.

![Gravelight icon](images/icon-192.png)

Gravelight is built with HTML, CSS, vanilla JavaScript, Canvas and Web Audio. It has no frameworks, libraries or build tools. The game art is drawn with code, and all sounds are generated with Web Audio. The only image files are the app icons.

## Contents

- [How to play](#how-to-play)
- [Controls](#controls)
- [Features](#features)
- [Getting started](#getting-started)
- [Install and offline play](#install-and-offline-play)
- [Save data](#save-data)
- [Project structure](#project-structure)

## How to play

Run from the Hollow for as long as you can. Jump over roots, spikes, gaps and falling trees, and slide under branches. Collect soul orbs and lanterns to widen your light and push the Hollow back.

## Controls

| Action | Keyboard | Phone |
|---|---|---|
| Jump | `Space`, `Up`, `W` | Swipe up |
| Slide | `Down`, `S` | Swipe down |
| Pause | `P`, `Esc` | Pause button |
| Show hitboxes (debug) | `H` | Not available |

## Features

### Running and obstacles

- Automatic running, with speed rising from 220 to 420 world units per second
- Jump buffering, and swiping down in mid-air to fast-drop into a slide
- Obstacles: roots, spikes, gaps, hanging branches and falling trees
- Jump scares: falling trees, dropping branches and bursting ground spikes. They stay hidden until 0.5 s before arrival, then appear with a loud cue and screen shake
- Darkness is capped at 0.7 opacity, so obstacles stay readable

### Collectibles and power-ups

| Item | Effect |
|---|---|
| Soul orb | Currency. Widens your glow (up to +100, fades after 3 s). Every 10 orbs pushes the Hollow back by 0.1 |
| Lantern | Extra light and a bigger push-back |
| Shield | Absorbs one hit (does not protect from pits) |
| Magnet | Pulls in orbs |
| Immortality | No damage or falls; pits are covered with planks |

The HUD shows the timers of active power-ups.

### Injury system

- The first hit injures you: you limp and hunch, your outfit tears, the screen edge flashes red, and the Hollow stays close (closeness 0.6 or higher)
- 10 seconds of clean running heals you
- A second hit while injured ends the run
- Falling into a pit ends the run unless you are immortal

### Shop

**Outfits** are cosmetic only and share the same hitbox.

| Outfit | Price |
|---|---|
| Wanderer | Free |
| Gravedigger | 150 |
| Crimson | 300 |
| Spectre | 600 |

**Upgrades** are available for Shield, Magnet and Immortality.

| Level | Boost | Price |
|---|---|---|
| Lv1 | +30% | 100 |
| Lv2 | +60% | 220 |

Each upgrade lasts 5 runs. Buying again resets it to 5 runs, and levels do not stack.

### Menus

- Animated main menu, Shop, Settings, Help, High Score (top 5), Pause and Game Over screens
- Volume slider (0 to 100) in Settings
- Reset Progress deletes coins, outfits, upgrades and high scores, but keeps your volume
- The game pauses automatically when the tab is hidden
- Sound starts after your first tap or key press

## Getting started

1. Clone or download this repository.
2. Open the folder in VS Code.
3. Start **Live Server** on `index.html`.

A local server is needed for the service worker to run. Opening the file directly will not work.

## Install and offline play

Gravelight is a Progressive Web App. Open it in a supported browser and choose **Install** or **Add to Home Screen**.

After the first successful load, the game works offline. When you are online, the service worker checks for updates in the background, and they apply on a later launch.

## Save data

Progress is stored in `localStorage` through `js/core/storage.js`, with safe defaults if reading or writing fails.

| Key | Contents |
|---|---|
| `gravelight.scores` | Top 5 scores |
| `gravelight.profile` | Coins, owned and equipped outfits, upgrades, volume |
| `gravelight.muted` | Legacy key, migrated to volume 0 or 80 on first load |

## Project structure

```
gravelight/
├── index.html          # Canvas, HUD, menu screens and reset dialog
├── manifest.json       # Web app manifest
├── sw.js               # Service worker for offline play
├── README.md
├── css/
│   └── style.css       # Layout and menu styling
├── images/
│   ├── icon-192.png    # App icon
│   └── icon-512.png    # App icon
└── js/
    ├── main.js         # Game modes, update and render
    ├── config.js       # Tuning values
    ├── audio/
    │   └── sound.js    # Generated sounds
    ├── core/
    │   ├── canvas.js   # Screen scaling
    │   ├── input.js    # Keyboard and swipes
    │   ├── loop.js     # Fixed-timestep game loop
    │   └── storage.js  # Saved data
    ├── entities/
    │   ├── monster.js  # The Hollow
    │   └── player.js   # The runner
    ├── render/
    │   ├── background.js  # Scenery
    │   └── effects.js     # Darkness, screen shake and injury flash
    ├── ui/
    │   └── screens.js     # Menu screens
    └── world/
        ├── chunks.js      # Obstacle types and path pieces
        ├── collision.js   # Hit and fall checks
        ├── events.js      # Haunted events and jump scares
        ├── items.js       # Orbs, lanterns and power-ups
        ├── path.js        # Spawning and drawing obstacles
        └── shopData.js    # Outfits, upgrades and prices
```