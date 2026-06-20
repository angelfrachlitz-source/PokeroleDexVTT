// Deno port of @pokeroledex/rules-engine for the server-authoritative battle.
// Mirrors packages/rules-engine (combat.ts, type-chart.ts, index.ts). Keep in sync.
import { rollPool, type DiceRollResult } from './dice.ts';

type Relations = { superEffective: string[]; notVeryEffective: string[]; noEffect: string[] };

const TYPE_CHART: Record<string, Relations> = {
  Normal: { superEffective: [], notVeryEffective: ['Rock', 'Steel'], noEffect: ['Ghost'] },
  Fire: { superEffective: ['Grass', 'Ice', 'Bug', 'Steel'], notVeryEffective: ['Fire', 'Water', 'Rock', 'Dragon'], noEffect: [] },
  Water: { superEffective: ['Fire', 'Ground', 'Rock'], notVeryEffective: ['Water', 'Grass', 'Dragon'], noEffect: [] },
  Electric: { superEffective: ['Water', 'Flying'], notVeryEffective: ['Electric', 'Grass', 'Dragon'], noEffect: ['Ground'] },
  Grass: { superEffective: ['Water', 'Ground', 'Rock'], notVeryEffective: ['Fire', 'Grass', 'Poison', 'Flying', 'Bug', 'Dragon', 'Steel'], noEffect: [] },
  Ice: { superEffective: ['Grass', 'Ground', 'Flying', 'Dragon'], notVeryEffective: ['Fire', 'Water', 'Ice', 'Steel'], noEffect: [] },
  Fighting: { superEffective: ['Normal', 'Ice', 'Rock', 'Dark', 'Steel'], notVeryEffective: ['Poison', 'Flying', 'Psychic', 'Bug', 'Fairy'], noEffect: ['Ghost'] },
  Poison: { superEffective: ['Grass', 'Fairy'], notVeryEffective: ['Poison', 'Ground', 'Rock', 'Ghost'], noEffect: ['Steel'] },
  Ground: { superEffective: ['Fire', 'Electric', 'Poison', 'Rock', 'Steel'], notVeryEffective: ['Grass', 'Bug'], noEffect: ['Flying'] },
  Flying: { superEffective: ['Grass', 'Fighting', 'Bug'], notVeryEffective: ['Electric', 'Rock', 'Steel'], noEffect: [] },
  Psychic: { superEffective: ['Fighting', 'Poison'], notVeryEffective: ['Psychic', 'Steel'], noEffect: ['Dark'] },
  Bug: { superEffective: ['Grass', 'Psychic', 'Dark'], notVeryEffective: ['Fire', 'Fighting', 'Poison', 'Flying', 'Ghost', 'Steel', 'Fairy'], noEffect: [] },
  Rock: { superEffective: ['Fire', 'Ice', 'Flying', 'Bug'], notVeryEffective: ['Fighting', 'Ground', 'Steel'], noEffect: [] },
  Ghost: { superEffective: ['Psychic', 'Ghost'], notVeryEffective: ['Dark'], noEffect: ['Normal'] },
  Dragon: { superEffective: ['Dragon'], notVeryEffective: ['Steel'], noEffect: ['Fairy'] },
  Dark: { superEffective: ['Psychic', 'Ghost'], notVeryEffective: ['Fighting', 'Dark', 'Fairy'], noEffect: [] },
  Steel: { superEffective: ['Ice', 'Rock', 'Fairy'], notVeryEffective: ['Fire', 'Water', 'Electric', 'Steel'], noEffect: [] },
  Fairy: { superEffective: ['Fighting', 'Dragon', 'Dark'], notVeryEffective: ['Fire', 'Poison', 'Steel'], noEffect: [] },
};

function getTypeEffectiveness(attackType: string, defenderTypes: string[]) {
  const r = TYPE_CHART[attackType];
  if (!r) return { modifier: 0, immune: false };
  let modifier = 0;
  for (const def of defenderTypes) {
    if (!def) continue;
    if (r.noEffect.includes(def)) return { modifier: 0, immune: true };
    if (r.superEffective.includes(def)) modifier += 1;
    else if (r.notVeryEffective.includes(def)) modifier -= 1;
  }
  return { modifier, immune: false };
}

export type AttrKey = 'strength' | 'dexterity' | 'vitality' | 'special' | 'insight';

export interface MoveSpec {
  name: string;
  type: string;
  category: 'Physical' | 'Special' | 'Support';
  power: number;
  accuracyAttribute: AttrKey | null;
  accuracySkill: number;
  damageAttribute: AttrKey | null;
  neverMiss: boolean;
  canEvade: boolean;
}

interface Combatant {
  id: string;
  name: string;
  side: 'ally' | 'enemy';
  types: string[];
  hp: { current: number; max: number };
  attributes: Record<AttrKey, number>;
  initiativeScore: number;
  initiativeRoll: number;
  actionsUsed: number;
  movesUsedThisRound: string[];
  ailments: { type: string; degree: number }[];
  buffs: Record<string, number>;
  debuffs: Record<string, number>;
  isFainted: boolean;
  isInFray: boolean;
  [key: string]: unknown;
}

export interface BattleState {
  round: number;
  status: string;
  background: string;
  weather: string | null;
  combatants: Combatant[];
  initiativeQueue: string[];
  activeCombatantId: string | null;
  phase: string;
  version: number;
  reactionTargetId?: string;
  pendingAction?: PendingAction;
  [key: string]: unknown;
}

interface PendingAction {
  attackerId: string;
  targetId: string;
  move: MoveSpec;
  accuracySuccesses: number;
  crit: boolean;
}

export interface BattleActionRequest {
  battleId: string;
  actorId: string;
  actionType: string;
  payload?: Record<string, unknown>;
}

interface Result {
  success: boolean;
  newState: BattleState;
  diceResults: DiceRollResult[];
  message: string;
  error?: string;
}

function painPenalty(c: Combatant) {
  if (c.hp.current <= 1) return 2;
  if (c.hp.current <= Math.floor(c.hp.max / 2)) return 1;
  return 0;
}

function eff(c: Combatant, attr: AttrKey) {
  let v = c.attributes[attr] ?? 0;
  v += c.buffs[attr] ?? 0;
  v -= c.debuffs[attr] ?? 0;
  if (attr === 'dexterity' && c.ailments.some((a) => a.type === 'paralysis')) v -= 2;
  return Math.max(0, v);
}

function defenseFor(c: Combatant, cat: MoveSpec['category']) {
  return cat === 'Special' ? eff(c, 'insight') : eff(c, 'vitality');
}

const WEATHER_BONUS: Record<string, string> = { sun: 'Fire', rain: 'Water', snow: 'Ice', hail: 'Ice' };

function damagePool(att: Combatant, def: Combatant, move: MoveSpec, crit: boolean, weather: string | null) {
  const attr = move.damageAttribute ? eff(att, move.damageAttribute) : 0;
  let pool = attr + move.power - defenseFor(def, move.category);
  if (att.types.includes(move.type)) pool += 1;
  if (crit) pool += 2;
  if (weather && WEATHER_BONUS[weather] === move.type) pool += 1;
  return Math.max(1, pool);
}

function applyDamage(c: Combatant, amount: number): Combatant {
  const current = Math.max(0, c.hp.current - amount);
  return { ...c, hp: { ...c.hp, current }, isFainted: current <= 0 };
}

function statusTick(c: Combatant, weather: string | null) {
  let dmg = 0;
  for (const a of c.ailments) {
    if (a.type === 'burn' || a.type === 'poison') dmg += 1;
    if (a.type === 'badly-poisoned') dmg += Math.max(1, a.degree);
  }
  if (weather === 'sandstorm' && !c.types.some((t) => ['Rock', 'Ground', 'Steel'].includes(t))) dmg += 1;
  return dmg;
}

const find = (s: BattleState, id: string) => s.combatants.find((c) => c.id === id);
const replace = (s: BattleState, c: Combatant) => s.combatants.map((x) => (x.id === c.id ? c : x));

function checkEnd(s: BattleState): BattleState {
  const allies = s.combatants.filter((c) => c.side === 'ally');
  const enemies = s.combatants.filter((c) => c.side === 'enemy');
  const aDown = allies.length > 0 && allies.every((c) => c.isFainted);
  const eDown = enemies.length > 0 && enemies.every((c) => c.isFainted);
  if (aDown || eDown) return { ...s, status: 'ended', phase: 'resolution', reactionTargetId: undefined };
  return s;
}

function applyResolved(s: BattleState, att: Combatant, target: Combatant, pending: PendingAction, dice: DiceRollResult[]): Result {
  const pool = damagePool(att, target, pending.move, pending.crit, s.weather);
  const roll = rollPool(pool, 1);
  dice.push(roll);
  const base = Math.max(1, roll.successes);
  const te = getTypeEffectiveness(pending.move.type, target.types);
  const finalDamage = te.immune ? 0 : Math.max(0, base + te.modifier);
  const damaged = applyDamage(target, finalDamage);
  let ns: BattleState = { ...s, combatants: replace(s, damaged), phase: 'action', reactionTargetId: undefined, pendingAction: undefined };
  ns = checkEnd(ns);
  const label = te.immune ? ' (immune)' : te.modifier > 0 ? ' (super effective)' : te.modifier < 0 ? ' (not very effective)' : '';
  return {
    success: true,
    newState: ns,
    diceResults: dice,
    message: `${att.name} hits ${target.name} for ${finalDamage} damage${label}${damaged.isFainted ? ` — ${target.name} fainted!` : ''}`,
  };
}

export function processBattleAction(state: BattleState, request: BattleActionRequest): Result {
  if (state.status === 'ended') {
    return { success: false, newState: state, diceResults: [], message: '', error: 'Battle has ended' };
  }
  const dice: DiceRollResult[] = [];

  switch (request.actionType) {
    case 'roll_initiative': {
      const combatants = state.combatants.map((c) => {
        const r = rollPool(1, 0);
        dice.push(r);
        return { ...c, initiativeRoll: (c.initiativeScore ?? 0) + (r.faces[0] ?? 1) };
      });
      const queue = [...combatants]
        .filter((c) => !c.isFainted)
        .sort((a, b) => (b.initiativeRoll - a.initiativeRoll) || (b.initiativeScore - a.initiativeScore))
        .map((c) => c.id);
      return {
        success: true,
        newState: { ...state, combatants, initiativeQueue: queue, activeCombatantId: queue[0] ?? null, status: 'active', phase: 'action', version: state.version + 1 },
        diceResults: dice,
        message: 'Initiative rolled',
      };
    }

    case 'move': {
      const attacker = find(state, request.actorId);
      const move = request.payload?.move as MoveSpec | undefined;
      const target = request.payload?.targetId ? find(state, request.payload.targetId as string) : undefined;
      if (!attacker || !move || !target) return { success: false, newState: state, diceResults: dice, message: '', error: 'invalid_move' };
      if (attacker.isFainted) return { success: false, newState: state, diceResults: dice, message: '', error: 'fainted' };
      if (attacker.actionsUsed >= 5) return { success: false, newState: state, diceResults: dice, message: '', error: 'no_actions_left' };
      if (attacker.movesUsedThisRound.includes(move.name)) return { success: false, newState: state, diceResults: dice, message: '', error: 'move_already_used' };

      const actionNumber = attacker.actionsUsed + 1;
      const updated: Combatant = { ...attacker, actionsUsed: actionNumber, movesUsedThisRound: [...attacker.movesUsedThisRound, move.name] };
      let working: BattleState = { ...state, combatants: replace(state, updated), version: state.version + 1 };

      let acc: DiceRollResult;
      if (move.neverMiss) {
        acc = { faces: [], poolSize: 0, successes: 1, requiredSuccesses: 1, isSuccess: true, isCriticalFail: false, isCriticalHit: false };
      } else {
        const pool = Math.max(0, (move.accuracyAttribute ? eff(updated, move.accuracyAttribute) : 0) + move.accuracySkill - painPenalty(updated));
        acc = rollPool(pool, Math.min(Math.max(actionNumber, 1), 5), true);
        dice.push(acc);
      }

      if (!acc.isSuccess) {
        return { success: true, newState: { ...working, phase: 'action' }, diceResults: dice, message: `${attacker.name} used ${move.name} — missed!` };
      }

      const pending: PendingAction = { attackerId: attacker.id, targetId: target.id, move, accuracySuccesses: acc.successes, crit: acc.isCriticalHit };
      const dealsDamage = move.damageAttribute !== null || move.power > 0;
      if (move.canEvade && dealsDamage && !target.isFainted) {
        return {
          success: true,
          newState: { ...working, phase: 'reaction', reactionTargetId: target.id, pendingAction: pending },
          diceResults: dice,
          message: `${attacker.name} used ${move.name} (${acc.successes} successes${acc.isCriticalHit ? ', CRIT' : ''}) — ${target.name} may react`,
        };
      }
      if (!dealsDamage) {
        return { success: true, newState: { ...working, phase: 'action' }, diceResults: dice, message: `${attacker.name} used ${move.name}` };
      }
      return applyResolved(working, updated, target, pending, dice);
    }

    case 'pass_reaction': {
      const pending = state.pendingAction;
      if (!pending) return { success: false, newState: state, diceResults: dice, message: '', error: 'no_pending' };
      return applyResolved({ ...state, version: state.version + 1 }, find(state, pending.attackerId)!, find(state, pending.targetId)!, pending, dice);
    }

    case 'evade': {
      const pending = state.pendingAction;
      if (!pending) return { success: false, newState: state, diceResults: dice, message: '', error: 'no_pending' };
      const attacker = find(state, pending.attackerId)!;
      const defender = find(state, pending.targetId)!;
      const skill = (request.payload?.skill as number) ?? 0;
      const roll = rollPool(eff(defender, 'dexterity') + skill, pending.accuracySuccesses);
      dice.push(roll);
      const reacted: Combatant = { ...defender, actionsUsed: Math.min(5, defender.actionsUsed + 1) };
      const working: BattleState = { ...state, combatants: replace(state, reacted), version: state.version + 1 };
      if (roll.isSuccess) {
        return { success: true, newState: { ...working, phase: 'action', reactionTargetId: undefined, pendingAction: undefined }, diceResults: dice, message: `${defender.name} evaded ${attacker.name}'s attack!` };
      }
      return applyResolved(working, attacker, reacted, pending, dice);
    }

    case 'clash': {
      const pending = state.pendingAction;
      if (!pending) return { success: false, newState: state, diceResults: dice, message: '', error: 'no_pending' };
      const attacker = find(state, pending.attackerId)!;
      const defender = find(state, pending.targetId)!;
      const skill = (request.payload?.skill as number) ?? 0;
      const attr: AttrKey = pending.move.category === 'Special' ? 'special' : 'strength';
      const roll = rollPool(eff(defender, attr) + skill, pending.accuracySuccesses);
      dice.push(roll);
      const reacted: Combatant = { ...defender, actionsUsed: Math.min(5, defender.actionsUsed + 1) };
      let working: BattleState = { ...state, combatants: replace(state, reacted), version: state.version + 1 };
      if (roll.isSuccess) {
        const dDef = applyDamage(reacted, 1);
        const dAtt = applyDamage(attacker, 1);
        working = { ...working, combatants: working.combatants.map((c) => (c.id === dDef.id ? dDef : c.id === dAtt.id ? dAtt : c)), phase: 'action', reactionTargetId: undefined, pendingAction: undefined };
        working = checkEnd(working);
        return { success: true, newState: working, diceResults: dice, message: `${defender.name} clashed — both take 1 damage` };
      }
      return applyResolved(working, attacker, reacted, pending, dice);
    }

    case 'switch':
    case 'item':
    case 'command': {
      const actor = find(state, request.actorId);
      if (!actor) return { success: false, newState: state, diceResults: dice, message: '', error: 'invalid_actor' };
      const cost = actor.isInFray ? 1 : 0;
      const updated: Combatant = { ...actor, actionsUsed: Math.min(5, actor.actionsUsed + cost) };
      return { success: true, newState: { ...state, combatants: replace(state, updated), version: state.version + 1 }, diceResults: dice, message: `${actor.name}: ${request.actionType}` };
    }

    case 'end_round': {
      const combatants = state.combatants.map((c) => {
        if (c.isFainted) return c;
        const tick = statusTick(c, state.weather);
        const damaged = tick > 0 ? applyDamage(c, tick) : c;
        return { ...damaged, actionsUsed: 0, movesUsedThisRound: [] };
      });
      let ns: BattleState = { ...state, combatants, round: state.round + 1, phase: 'action', reactionTargetId: undefined, pendingAction: undefined, version: state.version + 1 };
      ns = checkEnd(ns);
      return { success: true, newState: ns, diceResults: dice, message: `Round ${ns.round} started` };
    }

    default:
      return { success: false, newState: state, diceResults: dice, message: '', error: `Action type "${request.actionType}" not implemented` };
  }
}
