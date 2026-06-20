import type { Move } from '@pokeroledex/types';
import type { MoveSpec, AttrKey } from '@pokeroledex/rules-engine';

const ATTR_MAP: Record<string, AttrKey> = {
  strength: 'strength',
  dexterity: 'dexterity',
  vitality: 'vitality',
  special: 'special',
  insight: 'insight',
};

function toAttr(raw: string | undefined): AttrKey | null {
  if (!raw) return null;
  return ATTR_MAP[raw.trim().toLowerCase()] ?? null;
}

function toPower(power: number | string | undefined): number {
  if (typeof power === 'number') return power;
  const n = Number(power);
  return Number.isFinite(n) ? n : 0;
}

/** Translate a raw game-data Move into the rules-engine MoveSpec. */
export function toMoveSpec(move: Move): MoveSpec {
  const category: MoveSpec['category'] =
    move.Category === 'Physical' || move.Category === 'Special' ? move.Category : 'Support';
  const damageAttribute = category === 'Support' ? null : toAttr(move.Damage1) ?? (category === 'Special' ? 'special' : 'strength');
  const accuracyAttribute = toAttr(move.Accuracy1);
  const neverMiss = !move.Accuracy1 && !move.Accuracy2;
  return {
    name: move.Name,
    type: move.Type || 'Normal',
    category,
    power: toPower(move.Power),
    accuracyAttribute,
    accuracySkill: 1,
    damageAttribute,
    neverMiss,
    canEvade: category !== 'Support' && !neverMiss,
  };
}
