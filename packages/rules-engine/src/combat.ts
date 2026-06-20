import type { Combatant, WeatherType } from '@pokeroledex/types';
import { rollPool, getPainPenalty, type RngFn } from '@pokeroledex/dice';
import { getTypeEffectiveness } from './type-chart.js';

export type AttrKey = 'strength' | 'dexterity' | 'vitality' | 'special' | 'insight';

/**
 * Engine-facing description of a move, decoupled from the raw game-data shape.
 * Callers translate a game-data Move into this via `toMoveSpec` (web/edge side).
 */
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

const WEATHER_BONUS: Record<NonNullable<WeatherType>, string> = {
  sun: 'Fire',
  rain: 'Water',
  snow: 'Ice',
  hail: 'Ice',
  sandstorm: '',
  fog: '',
};

export function effectiveAttribute(combatant: Combatant, attr: AttrKey): number {
  let value = combatant.attributes[attr] ?? 0;
  value += combatant.buffs[attr] ?? 0;
  value -= combatant.debuffs[attr] ?? 0;
  if (attr === 'dexterity' && combatant.ailments.some((a) => a.type === 'paralysis')) {
    value -= 2;
  }
  return Math.max(0, value);
}

/** Defense in PokéRole: physical uses Vitality, special uses Insight. */
export function defenseFor(defender: Combatant, category: MoveSpec['category']): number {
  return category === 'Special'
    ? effectiveAttribute(defender, 'insight')
    : effectiveAttribute(defender, 'vitality');
}

export function computeAccuracyPool(attacker: Combatant, move: MoveSpec): number {
  const attrValue = move.accuracyAttribute
    ? effectiveAttribute(attacker, move.accuracyAttribute)
    : 0;
  const pain = getPainPenalty(attacker.hp.current, attacker.hp.max);
  return Math.max(0, attrValue + move.accuracySkill - pain);
}

export function requiredSuccessesForAction(actionNumber: number): number {
  return Math.min(Math.max(actionNumber, 1), 5);
}

export function rollAccuracy(
  attacker: Combatant,
  move: MoveSpec,
  actionNumber: number,
  rng?: RngFn,
) {
  const pool = computeAccuracyPool(attacker, move);
  const required = requiredSuccessesForAction(actionNumber);
  return rollPool(pool, { requiredSuccesses: required, isAccuracyRoll: true, rng });
}

export function weatherDieBonus(moveType: string, weather: WeatherType): number {
  if (!weather) return 0;
  return WEATHER_BONUS[weather] === moveType ? 1 : 0;
}

export interface DamageOptions {
  crit?: boolean;
  weather?: WeatherType;
}

export function computeDamagePool(
  attacker: Combatant,
  defender: Combatant,
  move: MoveSpec,
  opts: DamageOptions = {},
): number {
  const attrValue = move.damageAttribute ? effectiveAttribute(attacker, move.damageAttribute) : 0;
  const def = defenseFor(defender, move.category);
  let pool = attrValue + move.power - def;
  const stab = attacker.types.includes(move.type);
  if (stab) pool += 1;
  if (opts.crit) pool += 2;
  pool += weatherDieBonus(move.type, opts.weather ?? null);
  return Math.max(1, pool);
}

export interface DamageResult {
  rawSuccesses: number;
  typeModifier: number;
  immune: boolean;
  finalDamage: number;
}

export function resolveDamage(
  attacker: Combatant,
  defender: Combatant,
  move: MoveSpec,
  opts: DamageOptions = {},
  rng?: RngFn,
): { roll: ReturnType<typeof rollPool>; result: DamageResult } {
  const pool = computeDamagePool(attacker, defender, move, opts);
  const roll = rollPool(pool, { requiredSuccesses: 1, rng });
  // 0 successes still deals 1 damage.
  const base = Math.max(1, roll.successes);
  const eff = getTypeEffectiveness(move.type, defender.types);
  const finalDamage = eff.immune ? 0 : Math.max(0, base + eff.modifier);
  return {
    roll,
    result: {
      rawSuccesses: roll.successes,
      typeModifier: eff.modifier,
      immune: eff.immune,
      finalDamage,
    },
  };
}

export function applyDamage(combatant: Combatant, amount: number): Combatant {
  const current = Math.max(0, combatant.hp.current - amount);
  return { ...combatant, hp: { ...combatant.hp, current }, isFainted: current <= 0 };
}

/** End-of-round chip damage from burn/poison and sandstorm weather. */
export function statusTickDamage(combatant: Combatant, weather: WeatherType): number {
  let dmg = 0;
  for (const a of combatant.ailments) {
    if (a.type === 'burn' || a.type === 'poison') dmg += 1;
    if (a.type === 'badly-poisoned') dmg += Math.max(1, a.degree);
  }
  if (weather === 'sandstorm' && !combatant.types.some((t) => ['Rock', 'Ground', 'Steel'].includes(t))) {
    dmg += 1;
  }
  return dmg;
}
