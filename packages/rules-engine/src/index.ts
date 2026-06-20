import type { BattleState, Combatant, DiceRollResult } from '@pokeroledex/types';
import {
  rollPool,
  rollInitiative,
  getRequiredSuccesses,
  getPainPenalty,
  type RngFn,
} from '@pokeroledex/dice';
import {
  applyDamage,
  effectiveAttribute,
  resolveDamage,
  rollAccuracy,
  statusTickDamage,
  type MoveSpec,
} from './combat.js';

export type BattleActionType =
  | 'roll_initiative'
  | 'move'
  | 'evade'
  | 'clash'
  | 'pass_reaction'
  | 'switch'
  | 'item'
  | 'command'
  | 'end_round';

export interface BattleActionRequest {
  battleId: string;
  actorId: string;
  actionType: BattleActionType;
  payload: Record<string, unknown>;
}

export interface BattleActionResult {
  success: boolean;
  newState: BattleState;
  diceResults: DiceRollResult[];
  message: string;
  error?: string;
}

interface PendingAction {
  attackerId: string;
  targetId: string;
  move: MoveSpec;
  accuracySuccesses: number;
  crit: boolean;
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
  return {
    combatant: { ...combatant, initiativeRoll: total },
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
  if (modifier === 0) return 0; // immune sentinel (legacy signature)
  return Math.max(0, baseDamage + modifier);
}

export function getActionRequiredSuccesses(combatant: Combatant): number {
  return getRequiredSuccesses(combatant.actionsUsed + 1);
}

export function getCombatantPainPenalty(combatant: Combatant): number {
  return getPainPenalty(combatant.hp.current, combatant.hp.max);
}

function find(state: BattleState, id: string): Combatant | undefined {
  return state.combatants.find((c) => c.id === id);
}

function replace(state: BattleState, combatant: Combatant): Combatant[] {
  return state.combatants.map((c) => (c.id === combatant.id ? combatant : c));
}

function checkBattleEnd(state: BattleState): BattleState {
  const allies = state.combatants.filter((c) => c.side === 'ally');
  const enemies = state.combatants.filter((c) => c.side === 'enemy');
  const alliesDown = allies.length > 0 && allies.every((c) => c.isFainted);
  const enemiesDown = enemies.length > 0 && enemies.every((c) => c.isFainted);
  if (alliesDown || enemiesDown) {
    return { ...state, status: 'ended', phase: 'resolution', reactionTargetId: undefined };
  }
  return state;
}

function applyResolvedDamage(
  state: BattleState,
  attacker: Combatant,
  target: Combatant,
  pending: PendingAction,
  diceResults: DiceRollResult[],
  rng?: RngFn,
): BattleActionResult {
  const { roll, result } = resolveDamage(
    attacker,
    target,
    pending.move,
    { crit: pending.crit, weather: state.weather },
    rng,
  );
  diceResults.push(roll);
  const damaged = applyDamage(target, result.finalDamage);
  let newState: BattleState = {
    ...state,
    combatants: replace(state, damaged),
    phase: 'action',
    reactionTargetId: undefined,
    pendingAction: undefined,
  };
  newState = checkBattleEnd(newState);

  const effLabel = result.immune
    ? ' (immune)'
    : result.typeModifier > 0
      ? ' (super effective)'
      : result.typeModifier < 0
        ? ' (not very effective)'
        : '';
  const message = `${attacker.name} hits ${target.name} for ${result.finalDamage} damage${effLabel}${
    damaged.isFainted ? ` — ${target.name} fainted!` : ''
  }`;
  return { success: true, newState, diceResults, message };
}

/**
 * Pure, deterministic (given rng) battle reducer. Server (Edge Function) and the
 * local guest-mode engine both call this. See doc/05-combat-system.md.
 */
export function processBattleAction(
  state: BattleState,
  request: BattleActionRequest,
  rng?: RngFn,
): BattleActionResult {
  if (state.status === 'ended') {
    return { success: false, newState: state, diceResults: [], message: '', error: 'Battle has ended' };
  }

  const diceResults: DiceRollResult[] = [];

  switch (request.actionType) {
    case 'roll_initiative': {
      const rolled = state.combatants.map((c) => rollCombatantInitiative(c, rng).combatant);
      const queue = sortInitiativeQueue(rolled);
      const newState: BattleState = {
        ...state,
        combatants: rolled,
        initiativeQueue: queue,
        activeCombatantId: queue[0] ?? null,
        status: 'active',
        phase: 'action',
        version: state.version + 1,
      };
      return { success: true, newState, diceResults, message: 'Initiative rolled' };
    }

    case 'move': {
      const attacker = find(state, request.actorId);
      const move = request.payload.move as MoveSpec | undefined;
      const targetId = request.payload.targetId as string | undefined;
      const target = targetId ? find(state, targetId) : undefined;
      if (!attacker || !move || !target) {
        return { success: false, newState: state, diceResults, message: '', error: 'invalid_move' };
      }
      if (attacker.isFainted) {
        return { success: false, newState: state, diceResults, message: '', error: 'fainted' };
      }
      if (attacker.actionsUsed >= 5) {
        return { success: false, newState: state, diceResults, message: '', error: 'no_actions_left' };
      }
      if (attacker.movesUsedThisRound.includes(move.name)) {
        return { success: false, newState: state, diceResults, message: '', error: 'move_already_used' };
      }

      const actionNumber = attacker.actionsUsed + 1;
      const updatedAttacker: Combatant = {
        ...attacker,
        actionsUsed: actionNumber,
        movesUsedThisRound: [...attacker.movesUsedThisRound, move.name],
      };
      let working: BattleState = {
        ...state,
        combatants: replace(state, updatedAttacker),
        version: state.version + 1,
      };

      let acc: DiceRollResult;
      if (move.neverMiss) {
        acc = { faces: [], poolSize: 0, successes: 1, requiredSuccesses: 1, isSuccess: true, isCriticalFail: false, isCriticalHit: false };
      } else {
        acc = rollAccuracy(updatedAttacker, move, actionNumber, rng);
        diceResults.push(acc);
      }

      if (!acc.isSuccess) {
        return {
          success: true,
          newState: { ...working, phase: 'action' },
          diceResults,
          message: `${attacker.name} used ${move.name} — missed!`,
        };
      }

      const pending: PendingAction = {
        attackerId: attacker.id,
        targetId: target.id,
        move,
        accuracySuccesses: acc.successes,
        crit: acc.isCriticalHit,
      };

      // Support moves with no damage attribute resolve immediately (no reaction).
      const dealsDamage = move.damageAttribute !== null || move.power > 0;
      if (move.canEvade && dealsDamage && !target.isFainted) {
        working = {
          ...working,
          phase: 'reaction',
          reactionTargetId: target.id,
          pendingAction: pending as unknown as Record<string, unknown>,
        };
        return {
          success: true,
          newState: working,
          diceResults,
          message: `${attacker.name} used ${move.name} (${acc.successes} successes${
            acc.isCriticalHit ? ', CRIT' : ''
          }) — ${target.name} may react`,
        };
      }

      if (!dealsDamage) {
        return {
          success: true,
          newState: { ...working, phase: 'action' },
          diceResults,
          message: `${attacker.name} used ${move.name}`,
        };
      }

      return applyResolvedDamage(working, updatedAttacker, target, pending, diceResults, rng);
    }

    case 'pass_reaction': {
      const pending = state.pendingAction as unknown as PendingAction | undefined;
      if (!pending) {
        return { success: false, newState: state, diceResults, message: '', error: 'no_pending' };
      }
      const attacker = find(state, pending.attackerId)!;
      const target = find(state, pending.targetId)!;
      return applyResolvedDamage(
        { ...state, version: state.version + 1 },
        attacker,
        target,
        pending,
        diceResults,
        rng,
      );
    }

    case 'evade': {
      const pending = state.pendingAction as unknown as PendingAction | undefined;
      if (!pending) {
        return { success: false, newState: state, diceResults, message: '', error: 'no_pending' };
      }
      const attacker = find(state, pending.attackerId)!;
      const defender = find(state, pending.targetId)!;
      const skill = (request.payload.skill as number) ?? 0;
      const pool = effectiveAttribute(defender, 'dexterity') + skill;
      const roll = rollPool(pool, { requiredSuccesses: pending.accuracySuccesses, rng });
      diceResults.push(roll);

      const reacted: Combatant = { ...defender, actionsUsed: Math.min(5, defender.actionsUsed + 1) };
      let working: BattleState = { ...state, combatants: replace(state, reacted), version: state.version + 1 };

      if (roll.isSuccess) {
        return {
          success: true,
          newState: { ...working, phase: 'action', reactionTargetId: undefined, pendingAction: undefined },
          diceResults,
          message: `${defender.name} evaded ${attacker.name}'s attack!`,
        };
      }
      return applyResolvedDamage(working, attacker, reacted, pending, diceResults, rng);
    }

    case 'clash': {
      const pending = state.pendingAction as unknown as PendingAction | undefined;
      if (!pending) {
        return { success: false, newState: state, diceResults, message: '', error: 'no_pending' };
      }
      const attacker = find(state, pending.attackerId)!;
      const defender = find(state, pending.targetId)!;
      const skill = (request.payload.skill as number) ?? 0;
      const attr = pending.move.category === 'Special' ? 'special' : 'strength';
      const pool = effectiveAttribute(defender, attr) + skill;
      const roll = rollPool(pool, { requiredSuccesses: pending.accuracySuccesses, rng });
      diceResults.push(roll);

      const reactedDefender: Combatant = {
        ...defender,
        actionsUsed: Math.min(5, defender.actionsUsed + 1),
      };
      let working: BattleState = {
        ...state,
        combatants: replace(state, reactedDefender),
        version: state.version + 1,
      };

      if (roll.isSuccess) {
        // Clash succeeds: 1 damage to each.
        const dmgDefender = applyDamage(reactedDefender, 1);
        const dmgAttacker = applyDamage(attacker, 1);
        working = {
          ...working,
          combatants: working.combatants.map((c) =>
            c.id === dmgDefender.id ? dmgDefender : c.id === dmgAttacker.id ? dmgAttacker : c,
          ),
          phase: 'action',
          reactionTargetId: undefined,
          pendingAction: undefined,
        };
        working = checkBattleEnd(working);
        return {
          success: true,
          newState: working,
          diceResults,
          message: `${defender.name} clashed — both take 1 damage`,
        };
      }
      return applyResolvedDamage(working, attacker, reactedDefender, pending, diceResults, rng);
    }

    case 'switch':
    case 'item':
    case 'command': {
      const actor = find(state, request.actorId);
      if (!actor) {
        return { success: false, newState: state, diceResults, message: '', error: 'invalid_actor' };
      }
      const cost = actor.isInFray ? 1 : 0;
      const updated: Combatant = { ...actor, actionsUsed: Math.min(5, actor.actionsUsed + cost) };
      return {
        success: true,
        newState: { ...state, combatants: replace(state, updated), version: state.version + 1 },
        diceResults,
        message: `${actor.name}: ${request.actionType}`,
      };
    }

    case 'end_round': {
      let combatants = state.combatants.map((c) => {
        if (c.isFainted) return c;
        const tick = statusTickDamage(c, state.weather);
        const damaged = tick > 0 ? applyDamage(c, tick) : c;
        return { ...damaged, actionsUsed: 0, movesUsedThisRound: [] };
      });
      let newState: BattleState = {
        ...state,
        combatants,
        round: state.round + 1,
        phase: 'action',
        reactionTargetId: undefined,
        pendingAction: undefined,
        version: state.version + 1,
      };
      newState = checkBattleEnd(newState);
      return { success: true, newState, diceResults, message: `Round ${newState.round} started` };
    }

    default:
      return {
        success: false,
        newState: state,
        diceResults,
        message: '',
        error: `Action type "${request.actionType}" not implemented`,
      };
  }
}

export { rollPool, getRequiredSuccesses, getPainPenalty };
export { getTypeEffectiveness, TYPE_CHART } from './type-chart.js';
export {
  computeAccuracyPool,
  computeDamagePool,
  resolveDamage,
  applyDamage,
  effectiveAttribute,
  defenseFor,
  statusTickDamage,
  rollAccuracy,
  weatherDieBonus,
} from './combat.js';
export type { MoveSpec, AttrKey, DamageOptions, DamageResult } from './combat.js';
