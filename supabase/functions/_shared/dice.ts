const SUCCESS_THRESHOLD = 4;

export function rollDie(): number {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return (array[0] % 6) + 1;
}

export interface DiceRollResult {
  faces: number[];
  poolSize: number;
  successes: number;
  requiredSuccesses: number;
  isSuccess: boolean;
  isCriticalFail: boolean;
  isCriticalHit: boolean;
}

export function rollPool(
  poolSize: number,
  requiredSuccesses = 1,
  isAccuracyRoll = false,
): DiceRollResult {
  const effectivePool = Math.max(0, poolSize);
  const faces = Array.from({ length: effectivePool }, () => rollDie());
  const successes = faces.filter((f) => f >= SUCCESS_THRESHOLD).length;
  const isSuccess = successes >= requiredSuccesses;
  return {
    faces,
    poolSize: effectivePool,
    successes,
    requiredSuccesses,
    isSuccess,
    isCriticalFail: requiredSuccesses > 0 && successes <= requiredSuccesses - 3,
    isCriticalHit: isAccuracyRoll && isSuccess && successes >= requiredSuccesses + 3,
  };
}

export function getRequiredSuccesses(actionNumber: number): number {
  return Math.min(Math.max(actionNumber, 1), 5);
}
