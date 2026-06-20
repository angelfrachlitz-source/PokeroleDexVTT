# DATA_LAYER_CONTEXT — pokerole-data

> Use when working with `packages/game-data/` or loading game content.

## Source Data

`pokerole-data/` contains 2,660 JSON files. **Never modify these files.**

| Folder | Count | Entity |
|--------|------:|--------|
| Pokedex/ | 1,200 | Pokémon species/forms |
| Moves/ | 894 | Moves |
| Abilities/ | 305 | Abilities |
| Items/ | 236 | Items |
| Natures/ | 25 | Natures |

## Join Keys

1. **`Name`** (string) — primary key for cross-references
2. **`_id`** (slug) — secondary key for API lookups and item `ForPokemon`

## Loading Pattern

```typescript
import { createGameData } from '@pokeroledex/game-data';

const data = createGameData(); // loads pre-built index from dist/

const pikachu = data.getPokemonById('pikachu');
const pikachu2 = data.getPokemonByName('Pikachu');
const move = data.getMoveByName('Thunderbolt');
const ability = data.getAbilityByName('Static');
const item = data.getItemById('potion');
const nature = data.getNatureById('timid');
```

## Build Index

```bash
pnpm run build:game-data
# Runs scripts/build-game-data-index.ts
# Output: packages/game-data/dist/*.json
```

## Species → Related Data

```typescript
// Get all moves for a species at a given rank
function getMovesForRank(pokemon: PokedexEntry, rank: Rank): Move[] {
  const rankOrder = ['Starter','Rookie','Standard','Advanced','Expert','Ace'];
  const maxIdx = rankOrder.indexOf(rank);
  return pokemon.Moves
    .filter(m => rankOrder.indexOf(m.Learned) <= maxIdx)
    .map(m => data.getMoveByName(m.Name))
    .filter(Boolean);
}
```

## Forms

Mega/Regional forms are **separate files**:
- `Charizard.json` vs `Charizard (Mega X Form).json`
- Always match by exact `Name`, never assume base species

## GM Generator Pattern

```typescript
function generatePokemon(speciesId: string, rank: Rank): PokemonSheet {
  const species = data.getPokemonById(speciesId);
  const moves = getMovesForRank(species, rank).slice(0, 4);
  return {
    speciesId,
    rank,
    attributes: { /* distribute up to Max* for rank */ },
    hp: { current: species.BaseHP + vit, max: species.BaseHP + vit },
    moves: moves.map(m => m.Name),
    // ...
  };
}
```

## PokeAPI Mapping

Visual sprites via `@pokeroledex/pokeapi-client`. Mapping table at:
`packages/game-data/src/pokeapi-mapping.json`

**Never use PokeAPI for game stats.**

## Validation

Build script reports:
- Unresolved move references in Pokedex
- Unresolved ability references
- Unresolved evolution item/target references
- Orphaned JSON files

## Type Definitions

All interfaces in `@pokeroledex/types`. Data layer imports from there.

See `doc/07-pokerole-data-schema.md` for full schema reference.
