import type { DiceRollResult } from '@pokeroledex/types';

export const SUCCESS_THRESHOLD = 4;
export const CRITICAL_FAIL_MARGIN = 3;
export const CRITICAL_HIT_MARGIN = 3;
export const CHANCE_DIE_TRIGGER = 6;

export type RngFn = () => number;

/**
 * Cryptographically secure RNG returning integer in [1, sides].
 * Works in Node (crypto) and browser (crypto.getRandomValues).
 */
export function secureRandomInt(sides: number, rng?: RngFn): number {
  if (rng) return rng();
  const array = new Uint32Array(1);
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(array);
    return (array[0] % sides) + 1;
  }
  // Fallback for environments without crypto (tests only)
  return Math.floor(Math.random() * sides) + 1;
}

export function rollDie(sides = 6, rng?: RngFn): number {
  return secureRandomInt(sides, rng);
}

export function countSuccesses(faces: number[]): number {
  return faces.filter((f) => f >= SUCCESS_THRESHOLD).length;
}

export function rollPool(
  poolSize: number,
  options: {
    requiredSuccesses?: number;
    isAccuracyRoll?: boolean;
    rng?: RngFn;
  } = {},
): DiceRollResult {
  const { requiredSuccesses = 1, isAccuracyRoll = false, rng } = options;
  const effectivePool = Math.max(0, poolSize);
  const faces: number[] = Array.from({ length: effectivePool }, () => rollDie(6, rng));
  const successes = countSuccesses(faces);

  const isSuccess = successes >= requiredSuccesses;
  const isCriticalFail =
    requiredSuccesses > 0 && successes <= requiredSuccesses - CRITICAL_FAIL_MARGIN;
  const isCriticalHit =
    isAccuracyRoll && isSuccess && successes >= requiredSuccesses + CRITICAL_HIT_MARGIN;

  return {
    faces,
    poolSize: effectivePool,
    successes,
    requiredSuccesses,
    isSuccess,
    isCriticalFail,
    isCriticalHit,
  };
}

export function rollChanceDice(count: number, rng?: RngFn): { faces: number[]; triggered: boolean } {
  const faces = Array.from({ length: count }, () => rollDie(6, rng));
  return {
    faces,
    triggered: faces.some((f) => f >= CHANCE_DIE_TRIGGER),
  };
}

export function rollInitiative(
  initiativeScore: number,
  rng?: RngFn,
): { roll: number; total: number } {
  const roll = rollDie(6, rng);
  return { roll, total: initiativeScore + roll };
}

export function getRequiredSuccesses(actionNumber: number): number {
  return Math.min(Math.max(actionNumber, 1), 5);
}

export function getPainPenalty(currentHp: number, maxHp: number): number {
  if (currentHp <= 1) return 2;
  if (currentHp <= Math.floor(maxHp / 2)) return 1;
  return 0;
}
