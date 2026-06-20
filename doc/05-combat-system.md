# 05 — Combat System (PokéRole 3.0 Reference)

> Source: `manual-pokerole/POKEROLE COREBOOK 3.0.md` — Pokémon Battles chapter (p.52–93)

## Time Structure

| Unit | Duration | Notes |
|------|----------|-------|
| **Scene** | Full battle | One encounter |
| **Round** | ~1 minute | All participants act; action counters reset at end |
| **Action** | Single act | Move, Maneuver, skill check, or Reaction |

## 8-Step Combat Flow

1. **Initiative** — roll once at start (reroll for new entrants)
2. **Order + Accuracy** — active combatant declares move, rolls accuracy
3. **Reaction window** — target may Evade/Clash/use Reaction move
4. **Damage** — roll damage pool if hit connects
5. **Resolution** — apply status, abilities, added effects
6. **Next turn** — advance initiative queue
7. **Repeat** 2–5 until all out of actions or pass
8. **End of Round** — burn/poison/sandstorm ticks, safe switches, trainer turn

## Initiative

```
Initiative Score = Dexterity + Alert
Initiative Roll  = Initiative Score + 1d6
```

- Sort descending by rolled Initiative
- Tie → higher Initiative Score wins; still tied → reroll
- Rolled once at combat start
- New entrant: reroll initiative
- Switch-out/in: keep or reroll (GM choice; book recommends keep)
- Mid-round switch-in: **cannot act until next Round**

## Action Economy

Each combatant gets up to **5 Actions per Round**.

| Action # | Required Successes |
|----------|-------------------|
| 1st | 1 |
| 2nd | 2 |
| 3rd | 3 |
| 4th | 4 |
| 5th | 5 |

Rules:
- Declaring a Move = 1 Action (includes accuracy roll)
- Reactions (Evade, Clash) = 1 Action each (even on failure)
- Max 1 Reaction per turn (yours or opponent's)
- Same Move cannot be used twice in one Round
- Evasion and Clash are NOT on the Multiple Action chart (always 1 success required)
- Can hold action; if both sides hold → Round ends

## Dice System

- **Pool** = Attribute + Skill points in d6
- **Success** = die shows 4, 5, or 6
- **Critical Failure**: successes ≥3 below required → bad ST outcome
- **Critical Hit**: accuracy successes ≥ required + 3 → **+2 damage dice**
- **Chance Dice**: roll X d6; any **6** triggers the effect

## Accuracy

From move entry: e.g. `Dexterity + Channel` or `Strength + Athletic` — pick one Attribute.

```
Required successes = Multiple Action threshold (1–5 based on action #)
```

Modifiers:
- **Low Accuracy X**: subtract X from accuracy successes (stacks with multi-action)
- **Pain penalty**: see Pain table below
- **Never Miss**: cannot Evade; can still Clash

## Damage Calculation

### Pool
```
Physical: Strength + MovePower − Target DEF
Special:  Special + MovePower − Target Sp.Def
Minimum pool = 1 die always
```

Bonuses to pool:
- **STAB**: +1 die if move type matches Pokémon type
- **Critical Hit**: +2 dice
- Abilities/moves may add/remove dice

### Roll
- Each success = 1 damage
- **0 successes still deals 1 damage**
- Super-Effective bonus requires ≥1 success on damage roll

### Type Modifiers (applied to total damage)
| Matchup | Modifier |
|---------|----------|
| Super-Effective | +1 |
| Not Very Effective | −1 |
| Extremely Effective (dual weak) | +2 |
| Barely Effective (dual resist) | −2 |
| Immune | 0 damage |

### Other Damage Types
- **Set Damage**: flat X, ignores defenses
- **Multi-target**: roll vs highest DEF first, chain down

## Pain Penalties

| HP State | Penalty |
|----------|---------|
| Full HP | 0 |
| ≤ half HP (round down) | −1 success |
| 1 HP | −2 successes |

Affects: Accuracy, Damage, Social attrs, Str/Dex/Special/Insight — NOT Vitality/Will.

## Reactions

### Evasion
`Dexterity + Evasion` — match/exceed foe accuracy successes → 0 damage and effects

### Clash
`Strength or Special + Clash` (by move category) — match/exceed → 1 damage each

### Priority
Higher Reaction number resolves first. Late Reactions resolve after main action.

### Cannot Evade/Clash
Social-accuracy moves, Never Miss, Support category (Clash), Set Damage, Battlefield-target, self/ally-only moves.

## Status Ailments

| # | Name | Type | Key Effect |
|---|------|------|------------|
| 1 | Burn (1°/2°/3°) | Fixed/Aggravating | End-of-round damage |
| 2 | Frozen Solid | Fixed | No actions; ice block 5 HP |
| 3 | Paralysis | Fixed | −2 Dexterity |
| 4 | Poison / Badly Poisoned | Fixed/Aggravating | 2 dmg/round escalating |
| 5 | Sleep | Fixed | No actions; wake on Insight roll |
| 6 | Confusion | Volatile | Fail Insight → self-hit |
| 7 | Flinch | Volatile | Wastes next Action |
| 8 | In Love | Volatile | Hold Back vs beloved |

- Different ailments can stack
- Same ailment again → next degree
- End-of-Round ticks for burns, poison, sandstorm

## Weather

| Weather | Effect |
|---------|--------|
| Sun | Fire +1 die; Water −1 total damage |
| Rain | Water +1 die; Fire −1; no 2°/3° burn |
| Sandstorm | 1 typeless dmg/round (non Rock/Ground/Steel) |
| Snow | Ice +1 die; +1 Frozen chance |

Override: last move wins; Ability vs Ability = Will roll.

## Trainer Participation

### Safe (Trainer Area)
- Commands are **free** from Trainer Area or full cover
- Can act during Pokémon's turn
- Turn before end of Round
- 5 Actions/Round
- 2 free send/recall switches per Round; extra = 1 Action each
- Safest switch: end of Round

### In the Fray
- Trainer rolls Initiative, has own turn
- Commands cost 1 Action
- Switch costs 1 Action each
- Mid-round switch-in Pokémon skips until next Round

## Ranks and Max Targets

| Rank | Max Targets in Range |
|------|---------------------|
| Starter | 1 |
| Rookie | 2 |
| Standard | 3 |
| Advanced | 4 |
| Expert | 5 |
| Ace | 6 |
| Master | 8 (+2 dice all skills, +3 HP/Will/Init/DEF) |
| Champion | 10 |

## VTT Battle Tracker Fields

### Per Combatant
- Name, Rank, types, HP/maxHP, pain tier
- Initiative score + rolled value + queue position
- Actions used (0–5), moves used this round
- Status ailments + degrees
- Buffs/debuffs on attributes
- Held item, cover level, out-of-range flag
- Faint/disoriented flag

### Battle-Level
- Round number, weather, field effects (Spikes, screens, terrain)
- Initiative queue with acted markers
- End-of-round effect queue
- Official rules toggles (no medicine, no lethal, 1 status/Pokémon)

## Healing Cap in Battle
Max **3 HP per Round** (exceptions: Complete Heal, Max Potion, Full Restore).

## Faint
0 HP = Faint — no actions. Optional Lethal: damage while unconscious → lethal wounds.
