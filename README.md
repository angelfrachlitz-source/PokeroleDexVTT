# PokeroleDex VTT

Free browser-based Virtual Tabletop for **PokéRole Core 3.0** — play Pokémon tabletop RPG online with maps, battles, dice, and character sheets.

## Features (Roadmap)

- **Hub Room** — interactive pixel-art menu (Habbo-style)
- **Campaign VTT** — multiplayer maps, tokens, chat, dice log
- **Battle System** — full PokéRole 3.0 combat with turn order and action economy
- **Character Sheets** — trainer + Pokémon team management
- **Roguelike** — singleplayer Slay the Spire-style runs
- **Manual Browser** — searchable PokéRole Corebook 3.0

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 19, Vite, Phaser 3, Tailwind |
| Backend | Supabase (Auth, PostgreSQL, Realtime, Edge Functions) |
| Monorepo | pnpm + Turborepo |
| Game Data | `pokerole-data/` JSON (2,660 files) |
| Visuals | PokeAPI (cached sprites) |

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 9+

### Install

**Usa solo pnpm** (mai `npm install`):

```bash
pnpm install
```

### Build game data index

```bash
pnpm run build:game-data
```

### Build all packages

```bash
pnpm run build
```

### Run dev server

```bash
pnpm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### Run tests

```bash
pnpm run test
```

## Project Structure

```
PokeroleDex/
├── apps/web/              # React SPA
├── packages/
│   ├── types/             # Shared TypeScript interfaces
│   ├── game-data/         # pokerole-data loader
│   ├── dice/              # CSPRNG dice roller
│   ├── rules-engine/      # PokéRole combat logic
│   ├── pokeapi-client/    # Cached PokeAPI wrapper
│   ├── ui/                # Pixel-modern design system
│   └── i18n/              # IT/EN translations
├── pokerole-data/         # Game JSON (do not modify)
├── manual-pokerole/       # Corebook 3.0 (do not modify)
├── doc/                   # Architecture & design docs
├── supabase/              # Migrations + Edge Functions
└── scripts/               # Build scripts
```

## Documentation

| Doc | Description |
|-----|-------------|
| [doc/01-vision-and-scope.md](doc/01-vision-and-scope.md) | Project vision |
| [doc/03-architecture.md](doc/03-architecture.md) | System architecture |
| [doc/05-combat-system.md](doc/05-combat-system.md) | Battle rules reference |
| [doc/12-phased-roadmap.md](doc/12-phased-roadmap.md) | Implementation phases |
| [EXTERNAL_SETUP.md](EXTERNAL_SETUP.md) | Supabase, OAuth, Vercel setup |
| [AI_PROMPTS.md](AI_PROMPTS.md) | AI development prompts per phase |
| [doc/ai-context/](doc/ai-context/) | AI session context files |

## External Setup

Supabase, Google OAuth, and Vercel deployment require manual setup. See [EXTERNAL_SETUP.md](EXTERNAL_SETUP.md).

Copy environment variables:
```bash
cp apps/web/.env.example apps/web/.env.local
```

## License

Game data and rules belong to the PokéRole project. This VTT platform code is for personal/community use.
