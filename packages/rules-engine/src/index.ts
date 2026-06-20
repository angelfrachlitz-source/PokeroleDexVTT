import type { BattleState, Combatant, DiceRollResult } from '@pokeroledex/types';
import {
  rollPool,
  rollInitiative,
  getRequiredSuccesses,
  getPainPenalty,
  type RngFn,
} from '@pokeroledex/dice';

export interface BattleActionRequest {
  battleId: string;
  actorId: string;
  actionType: 'move' | 'evade' | 'clash' | 'switch' | 'item' | 'command' | 'end_round';
  payload: Record<string, unknown>;
}

export interface BattleActionResult {
  success: boolean;
  newState: BattleState;
  diceResults: DiceRollResult[];
  message: string;
  error?: string;
}

export function createInitialBattleState(background = 'field'): BattleState {
  return {
    round: 1,
    status: 'setup',
    background,
    weather: null,
    fieldEffects: [],
    combatants: [],
    initiativeQueue: [],
    activeCombatantId: null,
    phase: 'initiative',
    settings: {
      officialRules: true,
      lethalDamage: false,
      maxStatusesPerPokemon: 1,
    },
    version: 1,
  };
}

export function rollCombatantInitiative(
  combatant: Combatant,
  rng?: RngFn,
): { combatant: Combatant; roll: DiceRollResult } {
  const { roll, total } = rollInitiative(combatant.initiativeScore, rng);
  const updated: Combatant = {
    ...combatant,
    initiativeRoll: total,
  };
  return {
    combatant: updated,
    roll: {
      faces: [roll],
      poolSize: 1,
      successes: roll,
      requiredSuccesses: 0,
      isSuccess: true,
      isCriticalFail: false,
      isCriticalHit: false,
    },
  };
}

export function sortInitiativeQueue(combatants: Combatant[]): string[] {
  return [...combatants]
    .filter((c) => !c.isFainted)
    .sort((a, b) => {
      if (b.initiativeRoll !== a.initiativeRoll) return b.initiativeRoll - a.initiativeRoll;
      return b.initiativeScore - a.initiativeScore;
    })
    .map((c) => c.id);
}

export function calculateDamagePool(
  attackerAttr: number,
  movePower: number,
  targetDef: number,
  options: { stab?: boolean; crit?: boolean } = {},
): number {
  let pool = attackerAttr + movePower - targetDef;
  if (options.stab) pool += 1;
  if (options.crit) pool += 2;
  return Math.max(1, pool);
}

export function applyTypeModifier(baseDamage: number, modifier: number): number {
  if (modifier === 0) return 0; // immune
  return Math.max(0, baseDamage + modifier);
}

export function getActionRequiredSuccesses(combatant: Combatant): number {
  return getRequiredSuccesses(combatant.actionsUsed + 1);
}

export function getCombatantPainPenalty(combatant: Combatant): number {
  return getPainPenalty(combatant.hp.current, combatant.hp.max);
}

/**
 * Process a battle action. Full implementation in Phase 4.
 * Currently handles initiative setup and basic structure.
 */
export function processBattleAction(
  state: BattleState,
  request: BattleActionRequest,
  _rng?: RngFn,
): BattleActionResult {
  if (state.status === 'ended') {
    return {
      success: false,
      newState: state,
      diceResults: [],
      message: '',
      error: 'Battle has ended',
    };
  }

  const diceResults: DiceRollResult[] = [];
  let newState: BattleState = { ...state, version: state.version + 1 };

  switch (request.actionType) {
    case 'end_round': {
      newState = {
        ...newState,
        round: newState.round + 1,
        phase: 'initiative',
        combatants: newState.combatants.map((c) => ({
          ...c,
          actionsUsed: 0,
          movesUsedThisRound: [],
        })),
      };
      return {
        success: true,
        newState,
        diceResults,
        message: `Round ${newState.round} started`,
      };
    }
    default:
      return {
        success: false,
        newState: state,
        diceResults,
        message: '',
        error: `Action type "${request.actionType}" not yet implemented`,
      };
  }
}

export { rollPool, getRequiredSuccesses, getPainPenalty };
