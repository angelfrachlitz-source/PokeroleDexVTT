import type { DiceRollResult } from '@pokeroledex/types';
import { supabase } from '../../lib/supabase';

export interface RollRequest {
  poolSize: number;
  requiredSuccesses?: number;
  label?: string;
}

/**
 * Server-authoritative dice roll via the `dice-roll` Edge Function.
 * Never roll dice client-side for game logic (see project rules).
 */
export async function rollDice(req: RollRequest): Promise<DiceRollResult & { label?: string }> {
  if (!supabase) throw new Error('supabase_not_configured');
  const { data, error } = await supabase.functions.invoke('dice-roll', { body: req });
  if (error) throw error;
  return data as DiceRollResult & { label?: string };
}
