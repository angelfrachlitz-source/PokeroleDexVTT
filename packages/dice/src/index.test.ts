import { describe, it, expect } from 'vitest';
import {
  countSuccesses,
  rollPool,
  rollChanceDice,
  rollInitiative,
  getRequiredSuccesses,
  getPainPenalty,
  SUCCESS_THRESHOLD,
} from './index.js';

describe('countSuccesses', () => {
  it('counts faces >= 4 as successes', () => {
    expect(countSuccesses([1, 2, 3, 4, 5, 6])).toBe(3);
    expect(countSuccesses([1, 2, 3])).toBe(0);
    expect(countSuccesses([6, 6, 6])).toBe(3);
  });
});

describe('rollPool', () => {
  it('counts successes with deterministic rng', () => {
    let i = 0;
    const faces = [3, 4, 5, 6, 1];
    const result = rollPool(5, { requiredSuccesses: 2, rng: () => faces[i++] });
    expect(result.faces).toEqual([3, 4, 5, 6, 1]);
    expect(result.successes).toBe(3);
    expect(result.isSuccess).toBe(true);
  });

  it('detects critical failure', () => {
    const result = rollPool(3, {
      requiredSuccesses: 4,
      rng: () => 1,
    });
    expect(result.isCriticalFail).toBe(true);
    expect(result.isSuccess).toBe(false);
  });

  it('detects critical hit on accuracy rolls', () => {
    let i = 0;
    const faces = [6, 6, 6, 6, 6, 6, 6];
    const result = rollPool(7, {
      requiredSuccesses: 1,
      isAccuracyRoll: true,
      rng: () => faces[i++],
    });
    expect(result.isCriticalHit).toBe(true);
  });

  it('returns zero pool for negative size', () => {
    const result = rollPool(-1);
    expect(result.poolSize).toBe(0);
    expect(result.faces).toEqual([]);
  });
});

describe('rollChanceDice', () => {
  it('triggers on any 6', () => {
    const result = rollChanceDice(3, () => 6);
    expect(result.triggered).toBe(true);
  });

  it('does not trigger without 6', () => {
    const result = rollChanceDice(3, () => 3);
    expect(result.triggered).toBe(false);
  });
});

describe('rollInitiative', () => {
  it('adds d6 to initiative score', () => {
    const result = rollInitiative(5, () => 4);
    expect(result).toEqual({ roll: 4, total: 9 });
  });
});

describe('getRequiredSuccesses', () => {
  it('returns action number clamped 1-5', () => {
    expect(getRequiredSuccesses(1)).toBe(1);
    expect(getRequiredSuccesses(3)).toBe(3);
    expect(getRequiredSuccesses(5)).toBe(5);
    expect(getRequiredSuccesses(10)).toBe(5);
  });
});

describe('getPainPenalty', () => {
  it('returns correct pain penalties', () => {
    expect(getPainPenalty(10, 10)).toBe(0);
    expect(getPainPenalty(5, 10)).toBe(1);
    expect(getPainPenalty(1, 10)).toBe(2);
  });
});

describe('SUCCESS_THRESHOLD', () => {
  it('is 4 per PokéRole rules', () => {
    expect(SUCCESS_THRESHOLD).toBe(4);
  });
});
