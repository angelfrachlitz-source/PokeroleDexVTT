# 07 — PokéRole Data Schema

> Source: `pokerole-data/` — 2,660 JSON files across 5 folders

## Folder Inventory

| Folder | Count | One File = |
|--------|------:|------------|
| `Pokedex/` | 1,200 | One Pokémon species/form |
| `Moves/` | 894 | One move |
| `Abilities/` | 305 | One ability |
| `Items/` | 236 | One item |
| `Natures/` | 25 | One nature |

## Join Keys

1. **Primary**: display `Name` string (Pokedex → Moves, Abilities, Items)
2. **Secondary**: `_id` slug (items `ForPokemon`, API lookups)
3. No FK validation in source data — build-time validation recommended

## Pokedex Schema

```typescript
interface PokedexEntry {
  Number: number;
  DexID: string;           // "0025"
  Name: string;            // "Pikachu"
  _id: string;             // "pikachu"
  Type1: string;
  Type2: string;           // "" if mono-type
  BaseHP: number;
  Strength: number;
  MaxStrength: number;
  Dexterity: number;
  MaxDexterity: number;
  Vitality: number;
  MaxVitality: number;
  Special: number;
  MaxSpecial: number;
  Insight: number;
  MaxInsight: number;
  Ability1: string;
  Ability2: string;
  HiddenAbility: string;
  EventAbilities: string;
  RecommendedRank: Rank;
  Legendary: boolean;
  GoodStarter: boolean;
  GenderType: string;
  DexCategory: string;
  DexDescription: string;
  Height: { Meters: number; Feet: number };
  Weight: { Kilograms: number; Pounds: number };
  Image: string;           // "pikachu.png" (not bundled)
  Evolutions: Evolution[];
  Moves: LearnedMove[];
}
```

### Evolution Kinds
`Stat`, `Stone`, `Level`, `Trade`, `Mega`, `Form`, `Special`

### LearnedMove
```typescript
interface LearnedMove {
  Learned: Rank;  // Starter | Rookie | Standard | Advanced | Expert | Ace
  Name: string;
}
```

## Move Schema

```typescript
interface Move {
  Name: string;
  _id: string;
  Type: string;
  Category: 'Physical' | 'Special' | 'Support' | string;
  Power: number;            // 0 = non-damage
  Damage1: string;          // "Strength", "Special", etc.
  Damage2: string;
  Accuracy1: string;
  Accuracy2: string;
  Target: string;           // "Foe", "Self", etc.
  Effect: string;           // Human-readable rules
  Description: string;
  Attributes: Record<string, unknown>;
  AddedEffects?: {
    Ailments?: { Type: string; Affects: string; ChanceDice?: number }[];
    StatChanges?: { Stats: string[]; Stages: number; Affects: string; ChanceDice?: number }[];
    Heal?: { Type: string; Percentage: number; Target: string };
  };
}
```

## Ability Schema

```typescript
interface Ability {
  Name: string;
  _id: string;
  Effect: string;
  Description: string;
}
```

## Item Schema

```typescript
interface Item {
  Name: string;
  _id: string;
  Source: string;           // "Core 3.0" | "Core 3.0+"
  PMD: boolean;
  Pocket: string;
  Category: string;
  Description: string;
  OneUse: boolean;
  TrainerPrice: number;
  Image: string;
  // Category-specific optional fields:
  ForPokemon?: string;      // _id slug
  ForTypes?: string[];
  Boost?: string;
  Value?: number;
  HealthRestored?: number;
  Cures?: string[];
  MaxMovePower?: number;
}
```

### Item Pockets
`HeldItems`, `Medicine`, `TrainerItems`, `Pokeballs`, `EvolutionItem`, `TechnicalMachine`

## Nature Schema

```typescript
interface Nature {
  Name: string;
  Nature: string;           // "Timid (4)"
  Confidence: number;       // 1–4
  Keywords: string;
  Description: string;
  _id: string;
}
```

## Entity Graph

```
Pokedex ──Moves.Name──► Moves
        ──Ability1/2──► Abilities
        ──Evolutions.Item──► Items
        ──Evolutions.To/From──► Pokedex (other entries)

Items.ForPokemon ──► Pokedex._id
```

## Build-Time Index

The script `scripts/build-game-data-index.ts` produces:

```
packages/game-data/dist/
├── index.json          # Metadata + counts
├── pokedex.by-id.json  # Map _id → entry
├── pokedex.by-name.json
├── moves.by-id.json
├── moves.by-name.json
├── abilities.by-id.json
├── abilities.by-name.json
├── items.by-id.json
├── items.by-name.json
└── natures.by-id.json
```

Runtime loader (`@pokeroledex/game-data`):
```typescript
const pikachu = gameData.getPokemonById('pikachu');
const thunderbolt = gameData.getMoveByName('Thunderbolt');
const static = gameData.getAbilityByName('Static');
```

## Forms Handling

Mega, Regional, and special forms are **separate Pokedex files**:
- `Charizard.json` + `Charizard (Mega X Form).json`
- `Raichu.json` + `Raichu (Alolan Form).json`

Always match by exact `Name` string, not base species name.

## Data Validation (recommended at build time)

- [ ] All `Moves[].Name` in Pokedex resolve to a Move file
- [ ] All `Ability1/2/HiddenAbility` resolve to Ability files
- [ ] All `Evolutions[].Item` resolve to Item files
- [ ] All `Evolutions.To/From` resolve to Pokedex entries
- [ ] Report orphaned files
