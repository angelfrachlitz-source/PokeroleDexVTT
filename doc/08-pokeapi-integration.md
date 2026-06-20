# 08 — PokeAPI Integration

> API docs: https://pokeapi.co/docs/v2

## Purpose

PokeAPI provides **visual and lore content only**. All game stats, moves, and abilities come from `pokerole-data/`. Never use PokeAPI stats for combat calculations.

## Fair Use Policy (mandatory)

1. **Cache locally** — never re-fetch the same resource at runtime
2. **Preload at build** — download sprites during `scripts/preload-pokeapi.ts`
3. **Rate limit** — batch requests with delays in preload script
4. **No denial of service** — never loop all 1000+ Pokémon on every page load

## Endpoints Used

| Endpoint | VTT Use |
|----------|---------|
| `GET /pokemon/{id or name}` | Sprites (front_default, back_default), cries |
| `GET /pokemon-species/{id}` | Flavor text, color, habitat, genus |
| `GET /type/{id}` | Type icons/colors (visual backup) |
| `GET /location/{id}` | Roguelike biome names |
| `GET /location-area/{id}` | Encounter tables for roguelike |
| `GET /evolution-chain/{id}` | Evolution tree display (supplementary) |

## Sprite URLs

From `/pokemon/{name}`:
```json
{
  "sprites": {
    "front_default": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png",
    "back_default": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/back/25.png"
  }
}
```

Battle UI uses `front_default` for enemy, `back_default` for player Pokémon.

## Slug Mapping

`pokerole-data._id` does not always match PokeAPI slug:

| pokerole `_id` | PokeAPI slug | Notes |
|----------------|-------------|-------|
| `pikachu` | `pikachu` | Direct match |
| `charizard-mega-x-form` | `charizard-mega-x` | Manual mapping required |
| `arcanine-hisuian-form` | `arcanine-hisui` | Regional forms |

Mapping table maintained in:
```
packages/game-data/src/pokeapi-mapping.json
```

Build script validates mappings and flags unmapped forms.

## Caching Strategy

### Build-time (preload script)
```
scripts/preload-pokeapi.ts
  → downloads sprites for all pokerole-data species
  → saves to apps/web/public/assets/pokemon/{_id}.png
  → generates manifest.json
```

### Runtime (IndexedDB via @pokeroledex/pokeapi-client)
```typescript
const sprite = await pokeApiClient.getPokemonSprite('pikachu');
// 1. Check memory cache
// 2. Check IndexedDB
// 3. Check local /assets/pokemon/ manifest
// 4. Fetch from PokeAPI (last resort) + cache result
```

## Package API

```typescript
// @pokeroledex/pokeapi-client
interface PokeApiClient {
  getPokemon(nameOrId: string): Promise<CachedPokemon>;
  getPokemonSprite(speciesId: string): Promise<string>; // URL
  getSpeciesFlavorText(speciesId: string, lang?: 'it' | 'en'): Promise<string>;
  getTypeColor(typeName: string): Promise<string>;
  preload(speciesIds: string[]): Promise<void>;
}
```

## What NOT to Use from PokeAPI

- `stats[]` base values — use pokerole-data attributes
- `moves[]` learnsets — use pokerole-data Moves array
- `abilities[]` — use pokerole-data abilities
- `types[]` for effectiveness — implement type chart in rules-engine from pokerole rules

## Offline Fallback

If sprite not cached and network unavailable:
- Show placeholder silhouette (`/assets/pokemon/unknown.png`)
- Display species name text

## Future: Location-based Roguelike

For roguelike biome generation:
1. Map node type → location-area ID
2. Fetch encounter tables for wild Pokémon species
3. Cross-reference with pokerole-data for rank-appropriate encounters
4. Cache encounter tables at run start
