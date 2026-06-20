# 09 — UI/UX Guidelines

## Design Philosophy

Blend **nostalgic Pokémon DS aesthetics** (HeartGold/SoulSilver) with **modern web UX**:
- Pixel art for game world elements (sprites, icons, window frames)
- Clean modern UI for forms, chat, data panels
- Playful but functional — every click should feel rewarding

## Color Palette

| Token | Hex | Use |
|-------|-----|-----|
| `--color-grass` | `#5CB85C` | Primary actions, health bars |
| `--color-menu-blue` | `#4A90D9` | Navigation, links, info panels |
| `--color-fight-red` | `#E74C3C` | Fight button, damage, danger |
| `--color-bag-orange` | `#F39C12` | Bag/inventory actions |
| `--color-run-blue` | `#3498DB` | Secondary actions, run/flee |
| `--color-cream` | `#F5F0E1` | Window backgrounds |
| `--color-dark-border` | `#2C3E50` | Window borders, text |
| `--color-hp-green` | `#78C850` | HP bar fill |
| `--color-hp-yellow` | `#F8D030` | HP bar warning |
| `--color-hp-red` | `#F85888` | HP bar critical |
| `--color-exp-blue` | `#6890F0` | XP bar |

## Typography

| Element | Font | Size |
|---------|------|------|
| Page titles | Press Start 2P | 16–24px |
| Window headers | Press Start 2P | 12–14px |
| Body text | Inter | 14–16px |
| Chat messages | Inter | 14px |
| Dice log | JetBrains Mono | 13px |
| Stat numbers | JetBrains Mono | 14px bold |

## Window Frame Style (PixelWindow)

Inspired by DS/Pokémon menu windows:
```
┌─────────────────────────────┐
│ ■ TITLE BAR          [X]   │
├─────────────────────────────┤
│                             │
│   Content area (cream bg)   │
│                             │
├─────────────────────────────┤
│  [Tab1] [Tab2] [Tab3]       │
└─────────────────────────────┘
```

- 3px dark border with 1px inner highlight (top-left light, bottom-right shadow)
- Rounded corners NOT used — sharp pixel corners
- Close button: red pixel X

## Screen Layouts

### Login
- Full-screen pixel landscape background (parallax optional)
- Centered "Press Start" blinking prompt
- PokéRole VTT logo at top
- Auth form slides up on click

### Hub Room
- Full-screen Phaser canvas (isometric room)
- Minimal HUD overlay: username, manual button (top-right)
- Click hotspots show tooltip label on hover
- No traditional nav bar — room IS the menu

### Campaign VTT
```
┌──────────────────────────────────────────────┐
│ [Manual] [Sheets] [Battle]     Campaign Name│
├────────────────────────┬─────────────────────┤
│                        │  Chat Panel         │
│   Grid Map (Phaser)    ├─────────────────────┤
│                        │  Dice Log           │
├────────────────────────┤                     │
│  Action Bar            │  GM Panel (GM only) │
└────────────────────────┴─────────────────────┘
```

### Battle Overlay
- Full-screen modal over VTT
- Top: enemy Pokémon sprite + HP bar
- Bottom: player Pokémon sprite + HP bar + action buttons
- Side panel: turn order bar, action pips, combatant status
- Background: GM-selected biome image

### Character Sheet
- Tabbed PixelWindow: ALLENATORE | SQUADRA | BOX | ZAINO
- Trainer tab: portrait + attribute grid + skills
- Squadra: 2×3 grid of Pokémon cards
- Box: scrollable grid
- Zaino: item list with quantities

## Component Library (@pokeroledex/ui)

| Component | Props | Notes |
|-----------|-------|-------|
| `PixelWindow` | title, tabs, onClose | Base container |
| `PixelButton` | variant, size, disabled | fight/bag/pokemon/run variants |
| `StatBar` | current, max, type | HP/XP/Will bars |
| `TypeBadge` | type1, type2 | Colored type pills |
| `PokemonCard` | sheet, compact | Sprite + name + HP |
| `DiceRollDisplay` | faces, successes, label | Animated roll result |
| `TurnOrderBar` | combatants, active | Horizontal initiative queue |
| `ActionPips` | used, max | 5 pip indicators |
| `ChatMessage` | author, content, type | Color-coded by user |
| `StatusIcon` | ailment, degree | Burn/para/sleep icons |

## Interaction Patterns

### Dice Roll
1. Player clicks action requiring roll
2. Button shows loading spinner
3. Dice animate (0.5s) showing faces
4. Success count highlights in green/red
5. Result appended to dice log panel

### Token Drag (VTT)
- Grab cursor on hover
- Ghost preview while dragging
- Snap to grid on release
- GM tokens: red outline; player tokens: blue outline

### Battle Turn
- Active combatant highlighted in turn order bar
- Available moves pulse subtly
- Disabled moves grayed with tooltip (already used this round)
- Reaction window: yellow banner "Reaction Window — Evade or Clash?"

## Responsive Strategy

Primary target: **desktop** (1280×720 minimum).
Tablet: simplified layout, battle UI stacks vertically.
Mobile: not supported in v1 — show "use desktop" message.

## Accessibility

- All buttons keyboard-focusable
- ARIA labels on icon-only buttons
- Color not sole indicator (icons + text for status)
- Minimum contrast 4.5:1 on body text
- Screen reader announcements for dice results

## Mockup Notes (from AI-generated references)

Take inspiration only:
- ✅ Isometric hub room layout
- ✅ DS-style battle screen with 4 action buttons
- ✅ Tabbed character sheet window
- ✅ Split chat + dice log panel
- ✅ Roguelike node map with icon types
- ❌ Do NOT copy garbled/placeholder text from mockups
- ❌ Do NOT copy incorrect stat layouts

## Animation Guidelines

- Dice roll: 300–500ms
- HP bar decrease: 400ms ease-out
- Window open: scale 0.95→1 + fade, 200ms
- Token move: instant snap (no slide — grid-based)
- Turn indicator: subtle pulse, 1s loop
