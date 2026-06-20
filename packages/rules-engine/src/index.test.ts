import { describe, it, expect } from 'vitest';
import {
  createInitialBattleState,
  calculateDamagePool,
  applyTypeModifier,
  sortInitiativeQueue,
} from './index.js';
import type { Combatant } from '@pokeroledex/types';

describe('createInitialBattleState', () => {
  it('creates setup state with defaults', () => {
    const state = createInitialBattleState('cave');
    expect(state.status).toBe('setup');
    expect(state.background).toBe('cave');
    expect(state.round).toBe(1);
  });
});

describe('calculateDamagePool', () => {
  it('enforces minimum 1 die', () => {
    expect(calculateDamagePool(1, 2, 10)).toBe(1);
  });

  it('adds STAB and crit bonuses', () => {
    expect(calculateDamagePool(3, 2, 1, { stab: true, crit: true })).toBe(7);
  });
});

describe('applyTypeModifier', () => {
  it('returns 0 for immune', () => {
    expect(applyTypeModifier(5, 0)).toBe(0);
  });

  it('applies super-effective bonus', () => {
    expect(applyTypeModifier(3, 1)).toBe(4);
  });
});

describe('sortInitiativeQueue', () => {
  it('sorts by initiative roll descending', () => {
    const combatants: Combatant[] = [
      makeCombatant('a', 10, 5),
      makeCombatant('b', 15, 5),
      makeCombatant('c', 12, 5),
    ];
    expect(sortInitiativeQueue(combatants)).toEqual(['b', 'c', 'a']);
  });
});

function makeCombatant(id: string, roll: number, score: number): Combatant {
  return {
    id,
    type: 'pokemon',
    name: id,
    side: 'ally',
    rank: 'Rookie',
    types: ['Normal'],
    hp: { current: 10, max: 10 },
    attributes: { strength: 2, dexterity: 2, vitality: 2, special: 2, insight: 2 },
    alert: 0,
    initiativeScore: score,
    initiativeRoll: roll,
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
  };
}
