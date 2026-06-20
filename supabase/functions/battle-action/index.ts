import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.8';
import { rollPool, getRequiredSuccesses } from '../_shared/dice.ts';
import { corsHeaders, jsonResponse, optionsResponse } from '../_shared/cors.ts';

type ActionType = 'move' | 'evade' | 'clash' | 'switch' | 'item' | 'command' | 'end_round' | 'roll_initiative';

interface BattleActionRequest {
  battleId: string;
  actorId: string;
  actionType: ActionType;
  payload?: Record<string, unknown>;
}

interface BattleState {
  round: number;
  status: string;
  background: string;
  combatants: Array<Record<string, unknown>>;
  initiativeQueue: string[];
  activeCombatantId: string | null;
  phase: string;
  version: number;
  [key: string]: unknown;
}

function processAction(
  state: BattleState,
  request: BattleActionRequest,
): { success: boolean; newState: BattleState; message: string; diceResults: ReturnType<typeof rollPool>[]; error?: string } {
  if (state.status === 'ended') {
    return { success: false, newState: state, message: '', diceResults: [], error: 'Battle has ended' };
  }

  const diceResults: ReturnType<typeof rollPool>[] = [];

  switch (request.actionType) {
    case 'end_round': {
      const newState: BattleState = {
        ...state,
        version: state.version + 1,
        round: state.round + 1,
        phase: 'initiative',
        combatants: (state.combatants ?? []).map((c) => ({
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

    case 'roll_initiative': {
      const combatants = (state.combatants ?? []).map((c) => {
        const score = (c.initiativeScore as number) ?? 0;
        const roll = rollPool(1, 0);
        diceResults.push(roll);
        const total = score + (roll.faces[0] ?? 1);
        return { ...c, initiativeRoll: total };
      });

      const queue = [...combatants]
        .sort((a, b) => {
          const rollDiff = ((b.initiativeRoll as number) ?? 0) - ((a.initiativeRoll as number) ?? 0);
          if (rollDiff !== 0) return rollDiff;
          return ((b.initiativeScore as number) ?? 0) - ((a.initiativeScore as number) ?? 0);
        })
        .map((c) => c.id as string);

      const newState: BattleState = {
        ...state,
        version: state.version + 1,
        status: 'active',
        phase: 'action',
        combatants,
        initiativeQueue: queue,
        activeCombatantId: queue[0] ?? null,
      };

      return {
        success: true,
        newState,
        diceResults,
        message: 'Initiative rolled',
      };
    }

    case 'move': {
      const { poolSize, requiredSuccesses, moveName, isAccuracyRoll } = request.payload ?? {};
      const combatant = (state.combatants ?? []).find((c) => c.id === request.actorId);
      if (!combatant) {
        return { success: false, newState: state, message: '', diceResults: [], error: 'Combatant not found' };
      }

      const actionsUsed = (combatant.actionsUsed as number) ?? 0;
      const required = (requiredSuccesses as number) ?? getRequiredSuccesses(actionsUsed + 1);
      const pool = rollPool((poolSize as number) ?? 1, required, Boolean(isAccuracyRoll));
      diceResults.push(pool);

      const movesUsed = [...((combatant.movesUsedThisRound as string[]) ?? [])];
      if (moveName && movesUsed.includes(moveName as string)) {
        return { success: false, newState: state, message: '', diceResults, error: 'Move already used this round' };
      }
      if (moveName) movesUsed.push(moveName as string);

      const updatedCombatants = (state.combatants ?? []).map((c) =>
        c.id === request.actorId
          ? { ...c, actionsUsed: actionsUsed + 1, movesUsedThisRound: movesUsed }
          : c,
      );

      const newState: BattleState = {
        ...state,
        version: state.version + 1,
        combatants: updatedCombatants,
        phase: pool.isSuccess ? 'damage' : 'action',
      };

      return {
        success: true,
        newState,
        diceResults,
        message: pool.isSuccess
          ? `${request.actorId} hit with ${moveName ?? 'move'} (${pool.successes}/${required})`
          : `${request.actorId} missed (${pool.successes}/${required})`,
      };
    }

    case 'evade':
    case 'clash': {
      const { poolSize, requiredSuccesses } = request.payload ?? {};
      const pool = rollPool((poolSize as number) ?? 1, (requiredSuccesses as number) ?? 1);
      diceResults.push(pool);
      return {
        success: true,
        newState: { ...state, version: state.version + 1, phase: 'resolution' },
        diceResults,
        message: `${request.actionType}: ${pool.successes} successes`,
      };
    }

    default:
      return {
        success: false,
        newState: state,
        message: '',
        diceResults,
        error: `Action type "${request.actionType}" not yet implemented`,
      };
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return optionsResponse();

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');

    if (!supabaseUrl || !serviceRoleKey || !anonKey) {
      return jsonResponse({ error: 'Supabase env vars missing on Edge Function' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing Authorization header' }, 401);
    }

    const supabaseUser = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !userData.user) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }

    const body = (await req.json()) as BattleActionRequest;
    const { battleId, actorId, actionType, payload } = body;

    if (!battleId || !actorId || !actionType) {
      return jsonResponse({ error: 'battleId, actorId, actionType required' }, 400);
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    const { data: battle, error: battleError } = await supabaseAdmin
      .from('battles')
      .select('id, campaign_id, state_json, status')
      .eq('id', battleId)
      .single();

    if (battleError || !battle) {
      return jsonResponse({ error: 'Battle not found' }, 404);
    }

    const { data: membership } = await supabaseAdmin
      .from('campaign_members')
      .select('role')
      .eq('campaign_id', battle.campaign_id)
      .eq('user_id', userData.user.id)
      .maybeSingle();

    if (!membership) {
      return jsonResponse({ error: 'Not a campaign member' }, 403);
    }

    const state = battle.state_json as BattleState;
    const result = processAction(state, { battleId, actorId, actionType, payload });

    if (!result.success) {
      return jsonResponse({
        success: false,
        error: result.error,
        diceResults: result.diceResults,
      }, 400);
    }

    const { error: updateError } = await supabaseAdmin
      .from('battles')
      .update({
        state_json: result.newState,
        status: result.newState.status ?? battle.status,
      })
      .eq('id', battleId);

    if (updateError) {
      return jsonResponse({ error: updateError.message }, 500);
    }

    const primaryDice = result.diceResults[0] ?? null;
    const { data: logEntry, error: logError } = await supabaseAdmin
      .from('battle_log')
      .insert({
        battle_id: battleId,
        actor_id: actorId,
        action_type: actionType,
        dice_result_json: primaryDice,
        message: result.message,
      })
      .select()
      .single();

    if (logError) {
      return jsonResponse({ error: logError.message }, 500);
    }

    return jsonResponse({
      success: true,
      newState: result.newState,
      logEntry,
      diceResults: result.diceResults,
      message: result.message,
    });
  } catch (err) {
    return jsonResponse({ error: String(err) }, 500);
  }
});
