import type { BattleState } from '@pokeroledex/types';
import type { BattleActionRequest, BattleActionResult } from '@pokeroledex/rules-engine';
import { processBattleAction } from '@pokeroledex/rules-engine';
import { supabase } from '../../lib/supabase';

export async function createBattleRow(
  campaignId: string,
  mapId: string | null,
  background: string,
  state: BattleState,
): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('battles')
    .insert({
      campaign_id: campaignId,
      map_id: mapId,
      background,
      state_json: state,
      status: state.status,
    })
    .select('id')
    .single();
  if (error) throw error;
  return data.id as string;
}

export interface ActiveBattle {
  id: string;
  state: BattleState;
}

export async function fetchActiveBattle(campaignId: string): Promise<ActiveBattle | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('battles')
    .select('id, state_json, status')
    .eq('campaign_id', campaignId)
    .in('status', ['setup', 'active'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { id: data.id as string, state: data.state_json as BattleState };
}

export async function fetchBattle(battleId: string): Promise<BattleState | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('battles')
    .select('state_json')
    .eq('id', battleId)
    .single();
  if (error) throw error;
  return data.state_json as BattleState;
}

export interface DispatchResult {
  newState: BattleState;
  message: string;
}

/**
 * Server-authoritative when Supabase is configured (Edge Function rolls dice and
 * persists). Falls back to the local rules-engine for guest mode.
 */
export async function dispatchAction(
  battleId: string | null,
  state: BattleState,
  request: Omit<BattleActionRequest, 'battleId'>,
): Promise<DispatchResult> {
  if (supabase && battleId) {
    const { data, error } = await supabase.functions.invoke('battle-action', {
      body: { battleId, ...request },
    });
    if (error) throw error;
    if (!data?.success) throw new Error(data?.error ?? 'battle_action_failed');
    return { newState: data.newState as BattleState, message: data.message as string };
  }
  // Guest / offline fallback.
  const result: BattleActionResult = processBattleAction(state, { battleId: battleId ?? 'local', ...request });
  if (!result.success) throw new Error(result.error ?? 'battle_action_failed');
  return { newState: result.newState, message: result.message };
}
