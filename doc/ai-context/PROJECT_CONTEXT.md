# PROJECT_CONTEXT — PokeroleDex VTT

> Read this file at the start of every AI coding session.

## What Is This Project?

**PokeroleDex VTT** is a free browser-based Virtual Tabletop for **PokéRole Core 3.0** (Pokémon tabletop RPG). Players and GMs play online with maps, tokens, dice, battles, and character sheets.

## Repository Layout

```
PokeroleDex/
├── apps/web/                 # React 19 + Vite SPA
├── packages/
│   ├── types/                # Shared TypeScript interfaces
│   ├── game-data/            # pokerole-data JSON loader
│   ├── dice/                 # CSPRNG dice (no UI deps)
│   ├── rules-engine/         # PokéRole 3.0 combat logic
│   ├── pokeapi-client/       # Cached PokeAPI wrapper
│   ├── ui/                   # Pixel-modern design system
│   └── i18n/                 # IT/EN translations
├── pokerole-data/            # 2,660 game JSON files (DO NOT MODIFY)
├── manual-pokerole/          # Corebook 3.0 markdown (DO NOT MODIFY)
├── supabase/                 # Migrations + Edge Functions
├── scripts/                  # Build scripts
└── doc/                      # Architecture & design docs
```

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind v4, Phaser 3, Zustand, TanStack Query
- **Backend**: Supabase (Auth, PostgreSQL, Realtime, Storage, Edge Functions)
- **Deploy**: Vercel (frontend), Supabase cloud (backend)
- **i18n**: react-i18next, IT + EN UI

## Architecture Rules

1. **Packages never import from apps/web**
2. **Features never import from sibling features** — shared logic goes in packages
3. **Game stats from pokerole-data only** — PokeAPI is visual/lore only
4. **Dice rolls are server-authoritative** — Edge Functions use `@pokeroledex/dice`
5. **GM is source of truth** for battle state and map tokens
6. **SOLID + DRY** — one responsibility per package

## Key Documentation

| Topic | File |
|-------|------|
| Vision & scope | `doc/01-vision-and-scope.md` |
| Tech stack | `doc/02-tech-stack.md` |
| Architecture | `doc/03-architecture.md` |
| Database | `doc/04-database-schema.md` |
| Combat rules | `doc/05-combat-system.md` |
| Character sheets | `doc/06-character-sheets.md` |
| Data schema | `doc/07-pokerole-data-schema.md` |
| PokeAPI | `doc/08-pokeapi-integration.md` |
| UI/UX | `doc/09-ui-ux-guidelines.md` |
| Realtime | `doc/10-realtime-protocol.md` |
| Roguelike | `doc/11-roguelike-design.md` |
| Roadmap | `doc/12-phased-roadmap.md` |
| i18n | `doc/13-i18n-strategy.md` |
| External setup | `EXTERNAL_SETUP.md` |
| AI prompts | `AI_PROMPTS.md` |

## User Flow

```
Login → Hub Room → [PC: Roguelike | Suitcase: Campaign | Door: Logout]
Campaign → VTT Map → [Battle Overlay | Character Sheets]
Manual → always accessible
```

## Current Phase

Check `doc/ai-context/FEATURE_FLAGS.md` for what's implemented.

## Do NOT

- Modify files in `pokerole-data/` or `manual-pokerole/`
- Use PokeAPI stats for combat calculations
- Put game logic in React components (use `rules-engine`)
- Use `Math.random()` for dice (use `@pokeroledex/dice` with CSPRNG)
- Import Supabase client in packages (only apps/web and Edge Functions)
