# AI_PROMPTS — Sequential Development Prompts

> Copy-paste these prompts to AI assistants when implementing each phase.
> Always attach `doc/ai-context/PROJECT_CONTEXT.md` as context.

---

## Prompt 0 — Verify Scaffold (after Phase 0)

```
Read doc/ai-context/PROJECT_CONTEXT.md and doc/ai-context/FEATURE_FLAGS.md.

Verify the monorepo scaffold is complete:
- pnpm install works
- pnpm run build succeeds for all packages
- pnpm run test passes for @pokeroledex/dice
- build-game-data-index script produces packages/game-data/dist/

Fix any issues found. Do not start Phase 1 features yet.
```

---

## Prompt 1 — Foundation (Phase 1)

```
Read doc/ai-context/PROJECT_CONTEXT.md, doc/04-database-schema.md, doc/13-i18n-strategy.md, and EXTERNAL_SETUP.md.

Implement Phase 1 — Foundation:

1. Create supabase/migrations/001_initial_schema.sql from doc/04-database-schema.md (all tables + RLS policies + indexes)
2. Complete @pokeroledex/game-data loader (read from dist/ index files)
3. Complete @pokeroledex/i18n with IT/EN namespaces: common, auth, hub, campaign, battle, sheets, roguelike, manual
4. Create apps/web Supabase client in src/lib/supabase.ts
5. Implement auth feature: login form (email/password), Google OAuth button, register, logout, auth callback route
6. Create protected route wrapper
7. Create app shell layout with manual button (stub) and locale switcher
8. Create login screen with pixel background placeholder and Press Start UX
9. Create Edge Function supabase/functions/dice-roll/index.ts using @pokeroledex/dice
10. Add routes: /login, /hub (protected stub), /auth/callback

Follow doc/ai-context/CODING_STANDARDS.md. Update FEATURE_FLAGS.md when done.
Use i18n for all user-facing strings. Match UI style from doc/09-ui-ux-guidelines.md.
```

---

## Prompt 2 — Hub Room (Phase 2)

```
Read doc/ai-context/PROJECT_CONTEXT.md, doc/09-ui-ux-guidelines.md, and doc/11-roguelike-design.md.

Implement Phase 2 — Hub Room:

1. Install and configure Phaser 3 in apps/web
2. Create HubScene (src/scenes/HubScene.ts): isometric room with placeholder colored rectangles for furniture
3. Hotspots with click handlers:
   - PC → navigate to /roguelike
   - Suitcase → navigate to /campaign
   - Door → logout
   - Bookshelf → navigate to /manual
4. Trainer avatar sprite (colored placeholder square) in room center
5. Hover tooltips on hotspots (i18n labels from hub namespace)
6. React wrapper component HubRoom.tsx that mounts/unmounts Phaser
7. Stub pages for /roguelike, /campaign, /manual with "Coming soon" PixelWindow
8. Zustand store for hub state

Phaser canvas fills viewport. Minimal React HUD overlay (username top-right).
Update FEATURE_FLAGS.md when done.
```

---

## Prompt 3 — Campaign VTT Core (Phase 3)

```
Read doc/ai-context/PROJECT_CONTEXT.md, doc/04-database-schema.md, doc/10-realtime-protocol.md, doc/09-ui-ux-guidelines.md.

Implement Phase 3 — Campaign VTT Core:

1. Campaign lobby: create campaign (name → invite code), join by invite code
2. Campaign page layout: map area + chat panel + dice log + action bar (see doc/09 layout)
3. GM: upload map image to Supabase Storage map-images bucket
4. Phaser VttMapScene: render map image on grid, place/move tokens
5. map_tokens CRUD with Realtime sync (useCampaignRealtime hook)
6. Players auto-get trainer token; GM can place unlimited NPC/pokemon tokens
7. Chat panel: send/receive messages via messages table + Realtime
8. Dice roller button → calls dice-roll Edge Function → shows result in dice log
9. GM panel skeleton with Maps tab (load/switch maps)
10. Token drag with grid snap, debounced position update

Follow doc/10-realtime-protocol.md for channel subscriptions.
Update FEATURE_FLAGS.md when done.
```

---

## Prompt 4 — Battle System (Phase 4) ⭐

```
Read doc/ai-context/BATTLE_RULES_CONTEXT.md, doc/05-combat-system.md, doc/06-character-sheets.md, doc/ai-context/DATA_LAYER_CONTEXT.md.

Implement Phase 4 — Battle System (highest priority):

PART A — rules-engine package:
1. Implement @pokeroledex/rules-engine with full PokéRole 3.0 combat:
   - Initiative calculation
   - Action economy (1-5 escalating successes)
   - Accuracy rolls with multi-action penalty
   - Damage pipeline (pool, STAB, crit, type modifiers, pain)
   - Reactions (Evade, Clash)
   - Status ailments tracking
   - Weather effects
   - End of round processing
   - Trainer commands (safe zone vs in fray)
2. Extensive unit tests for every formula

PART B — Edge Function battle-action:
3. supabase/functions/battle-action/index.ts
4. Loads battle state, calls rules-engine, rolls dice server-side, persists, returns new state

PART C — Battle UI:
5. GM battle setup: add N enemies + Y players, select background, toggle official rules
6. GM Pokémon generator (random or species+rank) using game-data
7. Battle overlay modal with:
   - Turn order bar (TurnOrderBar component)
   - Action pips per combatant (ActionPips)
   - Move selection for active Pokémon
   - Reaction window UI
   - HP bars updating on damage
   - Battle log panel
8. Integrate with campaign Realtime (battles table subscription)
9. Return to VTT map when battle ends

Read doc/ai-context/battle-engine.mdc cursor rule.
Update FEATURE_FLAGS.md when done.
```

---

## Prompt 5 — Character Sheets (Phase 5)

```
Read doc/06-character-sheets.md, doc/07-pokerole-data-schema.md, doc/ai-context/DATA_LAYER_CONTEXT.md.

Implement Phase 5 — Character Sheets:

1. Trainer sheet form: name, rank, 4 attributes, skills, HP, Will
2. Pokémon sheet: species picker (search pokerole-data), rank, attributes, moves (filtered by rank), held item, nature
3. Team view: 6 slots grid with PokemonCard components
4. Box view: scrollable grid of stored Pokémon
5. Inventory: item list from pokerole-data Items, add/remove quantities
6. Persist to characters and pokemon_instances tables
7. Sheet overlay accessible from campaign VTT (PixelWindow with tabs)
8. GM can view all player sheets (read-only)

Use @pokeroledex/game-data for species/item lookups.
Update FEATURE_FLAGS.md when done.
```

---

## Prompt 6 — Manual Browser (Phase 6)

```
Read doc/01-vision-and-scope.md (manual section).

Implement Phase 6 — Manual Browser:

1. Build script to parse manual-pokerole/POKEROLE COREBOOK 3.0.md into sections (by headings)
2. Output indexed JSON to apps/web/public/manual/sections.json
3. Manual page with sidebar navigation (section tree)
4. Section content rendered as markdown
5. Full-text search with MiniSearch over section titles + content
6. Search highlights matching terms
7. Manual button in app shell (always visible) opens manual overlay or /manual route
8. Deep links: /manual?section=battles-initiative

Do NOT modify the source markdown file.
Update FEATURE_FLAGS.md when done.
```

---

## Prompt 7 — Roguelike (Phase 7)

```
Read doc/11-roguelike-design.md, doc/ai-context/BATTLE_RULES_CONTEXT.md.

Implement Phase 7 — Roguelike Singleplayer:

1. Roguelike lobby from Hub PC: New Run / Continue Run
2. Starter selection: 3 random GoodStarter species
3. Seeded node map generator (4 layers × 3 nodes + boss per floor, 3 floors)
4. Node map UI (SVG or canvas): clickable nodes, path highlighting
5. Node events:
   - Wild: battle vs random species at floor rank
   - Trainer: battle vs AI trainer with 1-3 Pokémon
   - Treasure: random item
   - Rest: heal 50% HP
   - Elite: harder trainer, better reward
   - Boss: floor boss
6. Battles use rules-engine with simple AI (highest power move)
7. Persist run state to roguelike_runs table (checkpoint per node)
8. Victory/defeat screens

Update FEATURE_FLAGS.md when done.
```

---

## Prompt 8 — Polish & QA

```
Read doc/ai-context/FEATURE_FLAGS.md and doc/09-ui-ux-guidelines.md.

Review all implemented features for:
1. Missing i18n keys (run check-i18n-keys script)
2. UI consistency with pixel-modern design system
3. All dice rolls going through server (no Math.random in battle)
4. Realtime reconnect handling
5. Error states and loading states on all async operations
6. Mobile redirect message (desktop-only v1)

Fix issues found. Update FEATURE_FLAGS.md with final status.
```

---

## General Rules for All Prompts

- Read `doc/ai-context/PROJECT_CONTEXT.md` first
- Follow `doc/ai-context/CODING_STANDARDS.md`
- Use `@pokeroledex/*` packages, don't duplicate logic
- All UI strings via i18n (IT + EN)
- Update `doc/ai-context/FEATURE_FLAGS.md` when completing features
- Do not modify `pokerole-data/` or `manual-pokerole/`
- Minimize scope — only implement what the prompt asks
