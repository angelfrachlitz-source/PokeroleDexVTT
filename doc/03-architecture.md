# 03 — Architecture

## High-Level Diagram

```mermaid
flowchart TB
  subgraph client [Client - apps/web]
    Router[React Router]
    Features[Feature Modules]
    Phaser[Phaser Scenes]
    Router --> Features
    Features --> Phaser
  end

  subgraph packages [Shared Packages]
    Types[@pokeroledex/types]
    GameData[@pokeroledex/game-data]
    Dice[@pokeroledex/dice]
    Rules[@pokeroledex/rules-engine]
    PokeAPI[@pokeroledex/pokeapi-client]
    UI[@pokeroledex/ui]
    I18n[@pokeroledex/i18n]
  end

  subgraph supabase [Supabase]
    Auth[Auth]
    DB[(PostgreSQL)]
    RT[Realtime]
    Storage[Storage]
    EF[Edge Functions]
  end

  Features --> UI
  Features --> I18n
  Features --> Rules
  Features --> GameData
  Rules --> Dice
  Rules --> GameData
  GameData --> Types
  Features --> Auth
  Features --> RT
  EF --> Dice
  EF --> DB
  RT --> DB
```

## SOLID Mapping

| Principle | Application |
|-----------|-------------|
| **S**ingle Responsibility | Each package has one job: `dice` only rolls, `rules-engine` only computes game state |
| **O**pen/Closed | Battle effects via strategy pattern (`AddedEffects` handlers); new ailments without modifying core loop |
| **L**iskov Substitution | `Combatant` interface shared by `PokemonCombatant`, `TrainerCombatant`, `NPCCombatant` |
| **I**nterface Segregation | `DiceRoller` interface separate from `BattleStateManager`; UI never imports DB types directly |
| **D**ependency Inversion | `rules-engine` depends on `DiceRoller` abstraction, not concrete Supabase implementation |

## Feature Module Structure

Each feature in `apps/web/src/features/{name}/`:

```
features/battle/
├── components/     # React UI components
├── hooks/          # useBattle, useTurnOrder
├── store/          # Zustand slice
├── api/            # Supabase queries/mutations
├── types.ts        # Feature-local types (re-export from @pokeroledex/types)
└── index.ts        # Public API of the feature
```

Features MUST NOT import from sibling features directly. Shared logic goes in packages.

## Data Flow: Battle Action

```mermaid
sequenceDiagram
  participant Player
  participant WebApp
  participant EdgeFn as Edge Function
  participant DB as PostgreSQL
  participant RT as Realtime
  participant GM

  Player->>WebApp: Select move, submit action
  WebApp->>EdgeFn: POST /battle-action
  EdgeFn->>EdgeFn: rules-engine.processAction()
  EdgeFn->>EdgeFn: dice.rollPool()
  EdgeFn->>DB: UPDATE battles.state_json
  EdgeFn->>DB: INSERT battle_log
  DB->>RT: Broadcast change
  RT->>WebApp: New battle state
  RT->>GM: New battle state
  WebApp->>Player: Update UI
```

## Dependency Rules

```
apps/web  →  packages/*  →  @pokeroledex/types
packages/rules-engine  →  packages/dice, packages/game-data
packages/ui  →  packages/i18n (peer)
packages/game-data  →  packages/types

FORBIDDEN:
  packages/dice  →  apps/web
  packages/rules-engine  →  apps/web
  packages/*  →  supabase client (only apps/web and Edge Functions)
```

## State Ownership

| State | Owner | Sync |
|-------|-------|------|
| Battle state | GM (server) | Realtime broadcast |
| Map tokens | GM writes, all read | Realtime |
| Character sheets | Player writes own, GM reads all | Realtime + RLS |
| Chat messages | Any member | Realtime + DB persist |
| Hub room position | Local only | None |
| Roguelike run | Player | DB persist on checkpoint |
| UI preferences | Local | localStorage |

## Build Pipeline

```mermaid
flowchart LR
  GameDataJSON[pokerole-data JSON] --> IndexScript[build-game-data-index.ts]
  IndexScript --> Bundle[packages/game-data/dist/index.json]
  Bundle --> WebBuild[Vite Build]
  PackagesBuild[packages/* tsc] --> WebBuild
  WebBuild --> Vercel[Vercel Deploy]
```

## Error Handling Strategy

- **Network errors**: TanStack Query retry with exponential backoff
- **Battle action rejected**: Return structured error from Edge Function; UI shows rule violation message
- **Realtime disconnect**: Show reconnect banner; queue outgoing actions
- **Auth expiry**: Redirect to login, preserve return URL
