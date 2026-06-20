# 02 — Tech Stack

## Overview

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Monorepo | pnpm workspaces + Turborepo | Parallel builds, shared deps, package isolation |
| Language | TypeScript 5.x | Type safety across packages |
| Frontend | React 19 + Vite 6 | Fast SPA, mature ecosystem |
| Routing | React Router v7 | Feature-based routes |
| Styling | Tailwind CSS v4 | Utility-first, themeable |
| UI Components | shadcn/ui + custom pixel layer | Accessible base + retro skin |
| Game Canvas | Phaser 3 | Hub isometric room + VTT grid map |
| Client State | Zustand | Lightweight, per-feature stores |
| Server State | TanStack Query v5 | Cache, sync, optimistic updates |
| i18n | react-i18next | IT/EN bilingual UI |
| Backend | Supabase | Auth, PostgreSQL, Realtime, Storage, Edge Functions |
| Deploy (FE) | Vercel | Free tier, auto-deploy from git |
| Game Data | `pokerole-data/` JSON (bundled) | Official PokéRole stats/rules data |
| Visual Data | PokeAPI v2 (cached) | Sprites, species flavor, locations |
| Testing | Vitest | Unit tests for dice, rules-engine |
| Linting | ESLint + Prettier | Consistent code style |

## Package Map

```
@pokeroledex/types          — Shared TypeScript interfaces
@pokeroledex/game-data      — JSON loader + build-time index
@pokeroledex/dice           — CSPRNG dice roller (zero UI deps)
@pokeroledex/rules-engine   — PokéRole 3.0 combat logic
@pokeroledex/pokeapi-client — Cached PokeAPI wrapper
@pokeroledex/ui             — Pixel-modern design system
@pokeroledex/i18n           — Translation namespaces IT/EN
apps/web                    — React SPA composition layer
```

## Why Supabase Edge Functions for Dice

Client-side `Math.random()` is manipulable. Battle integrity requires:
1. Client sends roll request (pool size, context)
2. Edge Function rolls via `crypto.getRandomValues()`
3. Result persisted to `battle_log` / `messages`
4. Broadcast via Supabase Realtime
5. All clients display server result only

## Why Phaser 3 (not pure React)

- Hub room needs isometric sprite rendering + click detection on furniture
- VTT map needs performant tile rendering with 50+ tokens
- React DOM would struggle with 60fps canvas game loops
- Phaser integrates via `react-phaser-fiber` or mount/unmount pattern

## Why Not Firebase

Supabase chosen for:
- PostgreSQL (relational data for campaigns, battles, sheets)
- Row Level Security (fine-grained access control)
- Edge Functions (Deno, share `@pokeroledex/dice` package)
- Open source, self-hostable if needed later

## Font Stack

| Use | Font |
|-----|------|
| Titles, buttons | Press Start 2P (Google Fonts) |
| Body, chat, forms | Inter (Google Fonts) |
| Dice log numbers | JetBrains Mono |

## Environment Variables

```env
# apps/web/.env.local
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_APP_URL=http://localhost:5173
```

Server-only (Edge Functions):
```env
SUPABASE_SERVICE_ROLE_KEY=
```

See [EXTERNAL_SETUP.md](../EXTERNAL_SETUP.md) for full setup guide.
