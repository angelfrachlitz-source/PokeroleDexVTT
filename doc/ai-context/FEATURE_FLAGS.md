# FEATURE_FLAGS — Implementation Status

> Update this file as features are completed.

## Legend

- ✅ Implemented and tested
- 🚧 In progress
- ⬜ Not started
- 🔮 Planned (future version)

## Phase 0 — Scaffold

| Feature | Status |
|---------|--------|
| Monorepo structure | ✅ |
| @pokeroledex/types | ✅ |
| @pokeroledex/dice | ✅ |
| @pokeroledex/ui (foundation) | ✅ |
| @pokeroledex/game-data (index script) | ✅ |
| @pokeroledex/i18n (foundation) | ✅ |
| Documentation (doc/) | ✅ |
| AI context files | ✅ |
| Cursor rules | ✅ |
| build-game-data-index script | ✅ |

## Phase 1 — Foundation

| Feature | Status |
|---------|--------|
| Supabase project + migrations (001 schema, 002 RLS/RPC/storage/realtime) | ✅ |
| Auth (email + Google OAuth, guest fallback) | ✅ |
| Login screen (Press Start + login/signup) | ✅ |
| App routing skeleton (protected routes, AppShell, mobile guard) | ✅ |
| Edge Function: dice-roll | ✅ |
| @pokeroledex/game-data loader | ✅ |
| i18n IT/EN namespaces (common/auth/hub/battle/campaign/sheets/roguelike/manual) | ✅ |

## Phase 2 — Hub

| Feature | Status |
|---------|--------|
| Phaser isometric room | ✅ |
| Clickable hotspots (PC/suitcase/bookshelf/arcade/door + tooltips) | ✅ |
| Trainer avatar placeholder | ✅ |
| Hub navigation + HUD overlay (hubStore) | ✅ |

## Phase 3 — Campaign VTT

| Feature | Status |
|---------|--------|
| Campaign create/join (invite code, RPC) | ✅ |
| Map upload (GM, Storage bucket) | ✅ |
| Grid map renderer (Phaser VttMapScene) | ✅ |
| Token drag + sync (realtime postgres_changes) | ✅ |
| Chat panel | ✅ |
| Dice roller UI (Edge Function + log) | ✅ |
| GM panel (basic: maps, tokens, start battle) | ✅ |

## Phase 4 — Battle

| Feature | Status |
|---------|--------|
| @pokeroledex/rules-engine (22 tests) | ✅ |
| Edge Function: battle-action (shared Deno port + persistence) | ✅ |
| Battle setup (GM, N vs Y) | ✅ |
| Pokémon generator (random / species + rank) | ✅ |
| Initiative + turn order | ✅ |
| Action economy (1→5 successes) | ✅ |
| Accuracy + damage (STAB, crit, type chart, pain) | ✅ |
| Reactions (Evade/Clash/Pass) | ✅ |
| Status ailments (end-of-round ticks) | ✅ |
| Weather + field effects (weather die bonus, sandstorm) | ✅ |
| End of round | ✅ |
| Battle backgrounds (mountain/field/city/cave) | ✅ |

## Phase 5 — Character Sheets

| Feature | Status |
|---------|--------|
| Trainer sheet | ⬜ |
| Pokémon sheet | ⬜ |
| Team + Box | ⬜ |
| Inventory | ⬜ |
| Sheet persistence | ⬜ |

## Phase 6 — Manual

| Feature | Status |
|---------|--------|
| Corebook section parser | ⬜ |
| Full-text search | ⬜ |
| Always-accessible button | ⬜ |

## Phase 7 — Roguelike

| Feature | Status |
|---------|--------|
| Node map generator | ⬜ |
| Starter selection | ⬜ |
| AI opponent battles | ⬜ |
| Run persistence | ⬜ |

## Packages Status

| Package | Status |
|---------|--------|
| @pokeroledex/types | ✅ |
| @pokeroledex/dice | ✅ |
| @pokeroledex/ui | ✅ |
| @pokeroledex/i18n | ✅ |
| @pokeroledex/game-data | ✅ |
| @pokeroledex/rules-engine | ✅ |
| @pokeroledex/pokeapi-client | ✅ |
| apps/web | 🚧 (vertical slice: auth → hub → campaign → battle) |
