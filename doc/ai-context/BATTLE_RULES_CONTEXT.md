# BATTLE_RULES_CONTEXT — PokéRole 3.0 Combat

> Use when implementing anything in `packages/rules-engine/` or `apps/web/src/features/battle/`.

## Combat Loop (8 Steps)

1. Initiative → 2. Accuracy → 3. Reaction → 4. Damage → 5. Resolution → 6. Next → 7. Repeat → 8. End of Round

## Initiative

```
Initiative Score = Dexterity + Alert
Initiative = Initiative Score + 1d6
```
Sort descending. Tie → higher Score. New entrant rerolls. Mid-round switch-in skips until next Round.

## Action Economy

Max **5 actions/round** per combatant. Required successes escalate:

| Action # | Successes needed |
|----------|-----------------|
| 1 | 1 |
| 2 | 2 |
| 3 | 3 |
| 4 | 4 |
| 5 | 5 |

- Move declaration = 1 action (includes accuracy roll)
- Reactions = 1 action (even on fail)
- Same move cannot repeat in same round
- Evasion/Clash always need 1 success (not on multi-action chart)

## Dice

- Pool = Attribute + Skill in d6
- Success = 4, 5, 6
- Crit fail: ≥3 below required
- Crit hit (accuracy): ≥ required + 3 → +2 damage dice
- Chance dice: X d6, any 6 triggers

## Damage

```
Physical pool = Strength + Power - DEF
Special pool  = Special + Power - SpDef
Min pool = 1 die
+ STAB (+1 die if type matches)
+ Crit (+2 dice)
Roll: 1 success = 1 damage (0 successes = 1 damage anyway)
Apply type modifier to TOTAL: SE +1, NVE -1, immune 0
```

## Pain

| HP | Penalty |
|----|---------|
| Full | 0 |
| ≤ half | -1 success |
| 1 HP | -2 successes |

## Reactions

- **Evade**: Dex + Evasion ≥ accuracy successes → 0 damage
- **Clash**: Str/Special + Clash ≥ accuracy → 1 dmg each
- Cannot evade: Never Miss, Social accuracy, Set Damage, Support (clash)

## Status (track degree)

Burn, Frozen, Paralysis (-2 Dex), Poison, Sleep, Confusion, Flinch, In Love.
End-of-round ticks for burn/poison/sandstorm.

## Weather

Sun (Fire +1 die), Rain (Water +1 die), Sandstorm (1 dmg), Snow (Ice +1 die).

## Trainer

- **Safe zone**: free commands, 2 free switches/round
- **In fray**: commands = 1 action, switch = 1 action

## Ranks → Max Targets

Starter=1, Rookie=2, Standard=3, Advanced=4, Expert=5, Ace=6, Master=8, Champion=10

## BattleState Shape (implement in rules-engine)

```typescript
interface BattleState {
  round: number;
  status: 'setup' | 'active' | 'paused' | 'ended';
  background: string;
  weather: Weather | null;
  fieldEffects: FieldEffect[];
  combatants: Combatant[];
  initiativeQueue: string[];  // combatant IDs in order
  activeCombatantId: string | null;
  phase: 'initiative' | 'action' | 'reaction' | 'damage' | 'resolution' | 'end_round';
  settings: BattleSettings;
  version: number;  // optimistic lock
}
```

## Server Authority

All dice in battle go through Edge Function `battle-action`. Client sends intent, server rolls and returns new state.

## Reference

Full details: `doc/05-combat-system.md` and `manual-pokerole/POKEROLE COREBOOK 3.0.md`
