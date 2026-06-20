# 12 — Phased Roadmap

## Phase Overview

```mermaid
gantt
  title PokeroleDex VTT Roadmap
  dateFormat YYYY-MM-DD
  section Foundation
    Phase0_Analysis     :done, p0, 2025-01-01, 7d
    Phase1_Foundation     :p1, after p0, 14d
  section Core
    Phase2_Hub            :p2, after p1, 10d
    Phase3_VTT            :p3, after p2, 21d
    Phase4_Battle         :p4, after p3, 28d
  section Features
    Phase5_Sheets         :p5, after p4, 14d
    Phase6_Manual         :p6, after p1, 10d
    Phase7_Roguelike      :p7, after p4, 21d
```

## Phase 0 — Analysis & Scaffold ✅ (current)

**Deliverables:**
- [x] `doc/` folder with 13 analysis documents
- [x] `doc/ai-context/` with 5 AI context files
- [x] `EXTERNAL_SETUP.md`, `AI_PROMPTS.md`
- [x] Monorepo scaffold (pnpm + turbo)
- [x] `@pokeroledex/types` base interfaces
- [x] `@pokeroledex/dice` with tests
- [x] `@pokeroledex/ui` foundation
- [x] `build-game-data-index.ts` script
- [x] `.cursor/rules/`
- [x] README

## Phase 1 — Foundation

**Depends on:** Phase 0

**Tasks:**
- Supabase project setup (see EXTERNAL_SETUP.md)
- Run migrations from `supabase/migrations/`
- Auth flow: login, register, Google OAuth, logout
- `@pokeroledex/game-data` full loader
- `@pokeroledex/i18n` IT/EN namespaces
- Edge Function: `dice-roll`
- Login screen with pixel background
- App shell layout + routing skeleton
- Protected routes

**Exit criteria:** User can register, login, see empty hub placeholder.

## Phase 2 — Hub Room

**Depends on:** Phase 1

**Tasks:**
- Phaser 3 isometric room scene
- Placeholder room art + furniture sprites
- Clickable hotspots: PC, Suitcase, Door, Bookshelf
- Trainer avatar sprite (placeholder)
- Navigation to feature routes on hotspot click
- Hub Zustand store

**Exit criteria:** User walks hub room, clicks hotspots, navigates to stub pages.

## Phase 3 — Campaign VTT Core

**Depends on:** Phase 2

**Tasks:**
- Campaign create/join with invite code
- Campaign lobby UI
- GM map upload to Supabase Storage
- Phaser grid map renderer
- Token place/drag with Realtime sync
- Chat panel with message persistence
- Dice roller UI (calls Edge Function)
- Dice log panel
- GM panel skeleton (maps tab)
- Player trainer token auto-place

**Exit criteria:** 2+ users join campaign, GM loads map, tokens sync, chat works.

## Phase 4 — Battle System ⭐ (highest priority)

**Depends on:** Phase 3

**Tasks:**
- `@pokeroledex/rules-engine` full implementation
- Edge Function: `battle-action`
- Battle setup UI (GM: add combatants, pick background)
- GM Pokémon generator (random + by species/rank)
- Initiative roll + turn order bar
- Action counter pips per combatant
- Move selection + accuracy roll
- Reaction window (Evade/Clash)
- Damage calculation + HP update
- Status ailment tracking
- Weather + field effects
- End of round processing
- Battle log integration
- Return to VTT map on battle end

**Exit criteria:** Full 2v3 battle playable with all core mechanics.

## Phase 5 — Character Sheets

**Depends on:** Phase 3 (can parallel with Phase 4)

**Tasks:**
- Trainer sheet form (attributes, skills, HP, Will)
- Pokémon sheet form (species picker, moves, items)
- Team 6-slot grid + Box
- Inventory management
- Sheet persistence to Supabase
- Sheet overlay accessible from VTT

**Exit criteria:** Player creates character, adds Pokémon, persists across sessions.

## Phase 6 — Manual Browser

**Depends on:** Phase 1 (can parallel)

**Tasks:**
- Corebook markdown parser → section index
- Section navigation sidebar
- Full-text search (MiniSearch)
- Always-accessible manual button in app shell
- Contextual links from battle UI to relevant rules

**Exit criteria:** User searches "paralysis", finds rule in < 1 second.

## Phase 7 — Roguelike Singleplayer

**Depends on:** Phase 4 (rules-engine)

**Tasks:**
- Node map generator (seeded)
- Starter selection screen
- Roguelike battle integration (AI opponent)
- Node events (treasure, rest, elite)
- Run persistence + resume
- Victory/defeat screens

**Exit criteria:** Player completes a 3-floor run solo.

## Dependency Graph

```mermaid
flowchart TD
  P0[Phase 0 Scaffold] --> P1[Phase 1 Foundation]
  P1 --> P2[Phase 2 Hub]
  P1 --> P6[Phase 6 Manual]
  P2 --> P3[Phase 3 VTT Core]
  P3 --> P4[Phase 4 Battle]
  P3 --> P5[Phase 5 Sheets]
  P4 --> P7[Phase 7 Roguelike]
```

## Risk-Ordered Priorities

If time-constrained, cut in this order (last = cut first):
1. ~~Phase 0~~ — never cut
2. Phase 1 Foundation — never cut
3. Phase 3 VTT Core — never cut
4. Phase 4 Battle — never cut
5. Phase 5 Sheets — simplify to read-only view
6. Phase 2 Hub — replace with simple nav menu temporarily
7. Phase 6 Manual — link to external PDF
8. Phase 7 Roguelike — defer to v2
