# 01 — Vision and Scope

## Vision

**PokeroleDex VTT** is a free, browser-based Virtual Tabletop for playing **PokéRole Core 3.0** — a tabletop RPG set in the Pokémon universe. The platform combines nostalgic pixel-art aesthetics (inspired by HeartGold/SoulSilver) with modern web UX to deliver a complete play experience: multiplayer campaigns, turn-based battles, character management, singleplayer roguelike runs, and an integrated rulebook browser.

## Target Users

| User | Needs |
|------|-------|
| **Game Master (GM)** | Load maps, place tokens, run battles, generate NPC Pokémon, manage encounters |
| **Player** | Join campaigns, move avatar/token, manage character sheet, participate in battles |
| **Solo Player** | Roguelike mode for casual PokéRole play without a group |
| **Rules Learner** | Searchable manual browser for quick rule lookups during play |

## Core Features (In Scope)

### 1. Authentication
- Email/password and Google OAuth via Supabase Auth
- User profiles with avatar config and locale preference (IT/EN)

### 2. Hub Room (Interactive Menu)
- Isometric pixel-art room (Phaser 3)
- Trainer avatar with clickable hotspots:
  - **PC** → Singleplayer Roguelike
  - **Suitcase** → Campaign lobby (join/create)
  - **Door** → Logout
  - **Bookshelf** (optional) → Manual browser
- Future: avatar customization

### 3. Campaign Mode (Core VTT)
- Create/join campaigns via invite code
- GM uploads grid maps; all participants see synced state
- Token system: trainers, player Pokémon, GM NPCs/Pokémon
- Real-time chat with dice roll log
- GM panel: map management, encounter tools, forced rolls
- Character sheet overlay (trainer + team + box + inventory)
- Battle overlay triggered by GM

### 4. Battle System (Highest Priority)
- Full PokéRole 3.0 combat: initiative, action economy, accuracy, damage, reactions, status, weather
- GM configures N enemies vs Y players
- Selectable battle backgrounds (mountain, field, city, cave, etc.)
- Turn order bar with action counters per combatant
- GM Pokémon generator: random or by species + rank with pre-filled sheets
- Server-authoritative dice rolls

### 5. Singleplayer Roguelike
- Slay the Spire-style node map
- Starter selection, random encounters, trainer battles, boss
- Uses same rules engine as campaign battles

### 6. Manual Browser
- Full PokéRole Corebook 3.0 readable in-app
- Full-text search across sections
- Always accessible from any screen

## Out of Scope (v1)

- Voice/video chat
- Mobile native apps
- Paid tiers or monetization
- User-generated map editor (beyond GM image upload)
- Full Pokédex encyclopedia (use PokeAPI sprites only)
- Mega/Dynamax/Z-Move/Terastallization advanced battle modes (Phase 2+)
- Avatar customization editor (placeholder only in v1)
- Offline play
- AI narrator / LLM integration

## Design Principles

1. **Rules fidelity** — Game mechanics must match PokéRole Core 3.0 manual
2. **GM authority** — GM is source of truth for battle and map state
3. **Fair dice** — Cryptographically secure random rolls, server-validated
4. **Modular architecture** — SOLID, DRY, feature-isolated packages
5. **Free hosting** — Supabase free tier + Vercel free tier
6. **Bilingual** — UI in IT/EN from day one; rulebook content stays Italian (source manual)

## Success Metrics

- A group of 2–5 players can complete a full battle session online
- GM can set up a battle with 3 enemies and 2 players in under 5 minutes
- Dice rolls are logged and auditable
- Manual search returns relevant rule sections in < 1 second
