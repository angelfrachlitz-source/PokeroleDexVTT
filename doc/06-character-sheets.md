# 06 — Character Sheets

> Source: PokéRole Corebook 3.0 — System Explained + Character Creation

## Trainer Sheet

### Attributes (max 5 for humans)
| Attribute | Italian | Used For |
|-----------|---------|----------|
| Strength | Forza | Physical tasks, some move accuracy |
| Dexterity | Destrezza | Initiative, Evasion, physical accuracy |
| Vitality | Vitalità | HP contribution, Defense |
| Special | — | Pokémon only (trainers use Skills) |
| Insight | Intuizione | Social, command multiple Pokémon |

### Derived Stats
```
Trainer HP = Base (from class/background) + Vitality
Will = from character creation
Dice Pool = sum of relevant Attribute + Skill for each roll
```

### Skills
Organized by Attribute. Examples:
- **Dexterity**: Athletic, Stealth, Evasion
- **Strength**: Clash, Intimidate
- **Vitality**: Tough, Medicine
- **Insight**: Channel, Perform, Empathy

### Trainer Fields (VTT UI)
- Name, class/background, rank
- 5 attributes with current/max
- HP / Will with bars
- Skills list with dice pools
- Inventory (bag) with item quantities
- Active campaign notes

## Pokémon Sheet

### Species Base (from `pokerole-data/Pokedex`)
- `BaseHP`, `Strength`, `Dexterity`, `Vitality`, `Special`, `Insight`
- `Max*` caps per attribute
- `Type1`, `Type2`
- `Ability1`, `Ability2`, `HiddenAbility`
- `RecommendedRank`

### Instance Fields (player/GM fills)
```
Total HP = BaseHP (species) + Vitality (current)
Defense  = Vitality (Option 1) or separate Sp.Def = Insight (Option 2)
```

| Field | Description |
|-------|-------------|
| Nickname | Optional display name |
| Rank | Starter → Champion |
| Level/XP | Progression tracking |
| Nature | From `pokerole-data/Natures` — Confidence 1–4 |
| Current HP | Battle tracking |
| Will | For disobedience/loyalty checks |
| Alert | Added to Initiative |
| Moves | Up to 4 active (from species learnset by rank) |
| Held Item | From inventory |
| Status | Active ailments |
| Happiness/Loyalty | For Battle Bonds, disobedience |

### Rank Progression
Ranks unlock move learnsets and increase Max Targets:
- Moves tagged `Learned: "Rookie"` available at Rookie rank
- Attribute caps increase per species `Max*` values
- Disobedience if Pokémon Rank > Trainer Rank

## Team & Box

| Slot | Purpose |
|------|---------|
| Team 1–6 | Active party (battle-ready) |
| Box 1–N | Stored Pokémon (expandable) |

VTT UI:
- Drag between team and box
- Quick-view card: sprite, name, HP bar, types
- Click to open full sheet

## Inventory (Bag)

Items from `pokerole-data/Items` organized by `Pocket`:
- `Medicine` — potions, status cures
- `Pokeballs` — capture items
- `TrainerItems` — gear, TMs
- `HeldItems` — equippable to Pokémon

Each item instance:
```json
{
  "itemId": "potion",
  "name": "Potion",
  "quantity": 3,
  "pocket": "Medicine"
}
```

## GM Pokémon Generator

Input: species name or random + rank

Output pre-filled sheet:
1. Load species from `pokerole-data/Pokedex` by name/`_id`
2. Set rank → filter moves by `Learned` ≤ rank
3. Distribute attribute points up to `Max*` for rank
4. Set HP = BaseHP + Vitality
5. Assign default nature (random or GM pick)
6. Set `RecommendedRank` as default if not specified

Random generation:
- Filter species by `RecommendedRank` ≤ target rank
- Exclude `Legendary: true` unless GM toggles
- Weight `GoodStarter: true` higher for low-rank encounters

## Sheet JSON Schema (stored in DB)

```typescript
interface TrainerSheet {
  name: string;
  rank: Rank;
  attributes: { strength: number; dexterity: number; vitality: number; insight: number };
  skills: Record<string, number>;
  hp: { current: number; max: number };
  will: { current: number; max: number };
  inventory: InventoryItem[];
}

interface PokemonSheet {
  speciesId: string;
  nickname?: string;
  rank: Rank;
  attributes: { strength: number; dexterity: number; vitality: number; special: number; insight: number };
  hp: { current: number; max: number };
  will: { current: number; max: number };
  alert: number;
  natureId: string;
  moves: string[];
  heldItemId?: string;
  ailments: AilmentInstance[];
  happiness: number;
  loyalty: number;
}
```

## Disobedience Check
When Pokémon Rank > Trainer Rank and commanded:
```
Roll Insight vs number of Pokémon commanded
Fail → Pokémon may ignore order (GM narrates)
```
