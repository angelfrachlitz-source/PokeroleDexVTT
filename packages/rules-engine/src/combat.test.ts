import { describe, it, expect } from 'vitest';
import type { Combatant, BattleState } from '@pokeroledex/types';
import { getTypeEffectiveness } from './type-chart.js';
import {
  computeAccuracyPool,
  computeDamagePool,
  resolveDamage,
  statusTickDamage,
  effectiveAttribute,
  type MoveSpec,
} from './combat.js';
import { createInitialBattleState, processBattleAction } from './index.js';

const alwaysSuccess = () => 6;
const alwaysFail = () => 1;

function combatant(overrides: Partial<Combatant> = {}): Combatant {
  return {
    id: 'c',
    type: 'pokemon',
    name: 'Test',
    side: 'ally',
    rank: 'Rookie',
    types: ['Fire'],
    hp: { current: 10, max: 10 },
    attributes: { strength: 3, dexterity: 3, vitality: 2, special: 3, insight: 2 },
    alert: 1,
    initiativeScore: 4,
    initiativeRoll: 0,
    actionsUsed: 0,
    movesUsedThisRound: [],
    ailments: [],
    buffs: {},
    debuffs: {},
    coverLevel: 0,
    outOfRange: false,
    isFainted: false,
    isDisoriented: false,
    isInFray: false,
    activeMoves: [],
    ...overrides,
  };
}

const ember: MoveSpec = {
  name: 'Ember',
  type: 'Fire',
  category: 'Special',
  power: 2,
  accuracyAttribute: 'dexterity',
  accuracySkill: 1,
  damageAttribute: 'special',
  neverMiss: false,
  canEvade: true,
};

describe('type chart', () => {
  it('super effective single type', () => {
    expect(getTypeEffectiveness('Water', ['Fire'])).toEqual({ modifier: 1, immune: false });
  });
  it('double super effective on dual type', () => {
    expect(getTypeEffectiveness('Rock', ['Fire', 'Flying']).modifier).toBe(2);
  });
  it('not very effective', () => {
    expect(getTypeEffectiveness('Fire', ['Water']).modifier).toBe(-1);
  });
  it('immunity', () => {
    expect(getTypeEffectiveness('Electric', ['Ground']).immune).toBe(true);
  });
});

describe('attribute and pools', () => {
  it('paralysis lowers dexterity by 2', () => {
    const c = combatant({ ailments: [{ type: 'paralysis', degree: 1 }] });
    expect(effectiveAttribute(c, 'dexterity')).toBe(1);
  });
  it('accuracy pool subtracts pain penalty', () => {
    const hurt = combatant({ hp: { current: 1, max: 10 } });
    // dexterity 3 + skill 1 - pain 2 = 2
    expect(computeAccuracyPool(hurt, ember)).toBe(2);
  });
  it('damage pool: special + power - insight + STAB', () => {
    const attacker = combatant();
    const defender = combatant({ types: ['Grass'], attributes: { ...combatant().attributes, insight: 1 } });
    // special 3 + power 2 - insight 1 + STAB 1 = 5
    expect(computeDamagePool(attacker, defender, ember)).toBe(5);
  });
});

describe('resolveDamage', () => {
  it('zero successes still deals 1 (plus type mod)', () => {
    const attacker = combatant();
    const defender = combatant({ types: ['Grass'] });
    const { result } = resolveDamage(attacker, defender, ember, {}, alwaysFail);
    // base 1 + super effective (+1) = 2
    expect(result.finalDamage).toBe(2);
  });
  it('immune deals 0', () => {
    const attacker = combatant({ types: ['Ghost'] });
    const normalMove: MoveSpec = { ...ember, type: 'Normal' };
    const defender = combatant({ types: ['Ghost'] });
    const { result } = resolveDamage(attacker, defender, normalMove, {}, alwaysSuccess);
    expect(result.immune).toBe(true);
    expect(result.finalDamage).toBe(0);
  });
});

describe('statusTickDamage', () => {
  it('burn deals 1', () => {
    const c = combatant({ ailments: [{ type: 'burn', degree: 1 }] });
    expect(statusTickDamage(c, null)).toBe(1);
  });
  it('sandstorm hits non-immune types', () => {
    const c = combatant({ types: ['Fire'] });
    expect(statusTickDamage(c, 'sandstorm')).toBe(1);
  });
});

describe('processBattleAction', () => {
  function setup(): BattleState {
    const s = createInitialBattleState('field');
    s.combatants = [
      combatant({ id: 'hero', side: 'ally' }),
      combatant({ id: 'foe', side: 'enemy', types: ['Grass'] }),
    ];
    return s;
  }

  it('rolls initiative and activates first combatant', () => {
    const res = processBattleAction(setup(), {
      battleId: 'b',
      actorId: 'hero',
      actionType: 'roll_initiative',
      payload: {},
    }, alwaysSuccess);
    expect(res.success).toBe(true);
    expect(res.newState.status).toBe('active');
    expect(res.newState.initiativeQueue.length).toBe(2);
  });

  it('move enters reaction phase on a hit', () => {
    const res = processBattleAction(setup(), {
      battleId: 'b',
      actorId: 'hero',
      actionType: 'move',
      payload: { move: ember, targetId: 'foe' },
    }, alwaysSuccess);
    expect(res.newState.phase).toBe('reaction');
    expect(res.newState.reactionTargetId).toBe('foe');
  });

  it('pass_reaction applies damage', () => {
    const moved = processBattleAction(setup(), {
      battleId: 'b',
      actorId: 'hero',
      actionType: 'move',
      payload: { move: ember, targetId: 'foe' },
    }, alwaysSuccess);
    const resolved = processBattleAction(moved.newState, {
      battleId: 'b',
      actorId: 'foe',
      actionType: 'pass_reaction',
      payload: {},
    }, alwaysSuccess);
    const foe = resolved.newState.combatants.find((c) => c.id === 'foe')!;
    expect(foe.hp.current).toBeLessThan(10);
  });

  it('prevents repeating the same move in a round', () => {
    let state = setup();
    const first = processBattleAction(state, {
      battleId: 'b', actorId: 'hero', actionType: 'move', payload: { move: ember, targetId: 'foe' },
    }, alwaysSuccess);
    const second = processBattleAction(first.newState, {
      battleId: 'b', actorId: 'hero', actionType: 'move', payload: { move: ember, targetId: 'foe' },
    }, alwaysSuccess);
    expect(second.error).toBe('move_already_used');
  });

  it('end_round resets actions and increments round', () => {
    const res = processBattleAction(setup(), {
      battleId: 'b', actorId: 'hero', actionType: 'end_round', payload: {},
    }, alwaysSuccess);
    expect(res.newState.round).toBe(2);
    expect(res.newState.combatants.every((c) => c.actionsUsed === 0)).toBe(true);
  });
});
