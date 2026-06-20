# 11 — Roguelike Design (Singleplayer)

## Overview

Slay the Spire-inspired node map where a solo player runs a PokéRole adventure: pick a starter, traverse branches, fight wild Pokémon and trainers, collect items, face a boss.

Uses `@pokeroledex/rules-engine` in solo mode (player + AI opponents).

## Run Structure

```
[Start] → [Floor 1 nodes...] → [Boss] → [Victory/Defeat]
```

A run has:
- **Seed** — deterministic map generation (CSPRNG from seed string)
- **Floor** — 3 floors in v1, each ending with a boss
- **Party** — 1 starter + up to 5 caught Pokémon
- **Inventory** — items found at treasure nodes
- **Permadeath** — faint all Pokémon = run over

## Node Types

| Icon | Type | Event |
|------|------|-------|
| Pokéball | Wild | Random wild Pokémon battle |
| Trainer head | Trainer | Trainer battle with 1–3 Pokémon |
| Treasure chest | Treasure | Random item (potion, ball, etc.) |
| Question mark | Event | Narrative choice (heal, trade, curse) |
| Rest site | Rest | Heal 50% HP all party or remove ailment |
| Hourglass | Elite | Stronger trainer, better reward |
| Boss | Boss | Floor boss battle |

## Map Generation

```typescript
interface RoguelikeMap {
  seed: string;
  floors: Floor[];
}

interface Floor {
  index: number;
  layers: NodeLayer[];  // 3–5 layers before boss
  bossNode: Node;
}

interface NodeLayer {
  nodes: Node[];          // 2–4 nodes per layer
  connections: [number, number][]; // edges to next layer
}

interface Node {
  id: string;
  type: NodeType;
  completed: boolean;
  data?: NodeData;       // pre-rolled encounter
}
```

Algorithm:
1. Seed RNG with `crypto.getRandomValues()` hashed to seed string
2. For each floor: generate 4 layers × 3 nodes with random connections
3. Pre-roll encounter data per node (species, rank, items)
4. Boss node at end — species from `RecommendedRank: Expert+`, `Legendary: false`

## Starter Selection

Present 3 random from `GoodStarter: true` species:
- Filter `RecommendedRank: Starter` or `Rookie`
- Player picks one → pre-filled sheet at Starter rank
- Moves: all `Learned: Starter` from species

## Encounter Scaling

| Floor | Wild Rank | Trainer Rank | Boss Rank |
|-------|-----------|--------------|-----------|
| 1 | Starter–Rookie | Rookie | Standard |
| 2 | Rookie–Standard | Standard | Advanced |
| 3 | Standard–Advanced | Advanced | Expert |

Wild Pokémon: random species where `RecommendedRank` ≤ floor max rank.

## Battle in Roguelike

- Same battle UI as campaign mode but single-player
- AI opponent: auto-selects highest Power move targeting player active Pokémon
- No GM panel — automated encounter setup from node data
- Victory: XP placeholder + chance for item drop
- Defeat (faint): run ends unless player has revives

## Rewards

| Source | Reward |
|--------|--------|
| Wild battle | Small XP, 10% item drop |
| Trainer battle | Medium XP, guaranteed item |
| Treasure node | Random Medicine or Pokéball |
| Elite | Rare item + XP |
| Boss | Floor clear — full heal + rare item |

## Persistence

State saved to `roguelike_runs` table:
- Checkpoint after each node completion
- Player can resume abandoned runs from Hub PC
- Seed stored for map regeneration consistency

## UI Flow

```
Hub → PC hotspot → Roguelike Lobby
  → [New Run] → Starter Select → Map View
  → Click available node → Battle/Event → Back to Map
  → Boss defeated → Floor transition or Victory screen
  → [Continue Run] from saved runs list
```

## Future Enhancements (out of v1)

- Meta-progression (unlock starters)
- Daily seeded runs with leaderboard
- Custom difficulty modifiers
- Multiple biomes affecting encounter tables
