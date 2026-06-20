import { serve } from 'https://deno.land/std@0.208.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.8';
import { jsonResponse, optionsResponse } from '../_shared/cors.ts';
import { processBattleAction, type BattleActionRequest, type BattleState } from '../_shared/battle.ts';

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
    if (!authHeader) return jsonResponse({ error: 'Missing Authorization header' }, 401);

    const supabaseUser = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !userData.user) return jsonResponse({ error: 'Unauthorized' }, 401);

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
    if (battleError || !battle) return jsonResponse({ error: 'Battle not found' }, 404);

    const { data: membership } = await supabaseAdmin
      .from('campaign_members')
      .select('role')
      .eq('campaign_id', battle.campaign_id)
      .eq('user_id', userData.user.id)
      .maybeSingle();
    if (!membership) return jsonResponse({ error: 'Not a campaign member' }, 403);

    const state = battle.state_json as BattleState;
    const result = processBattleAction(state, { battleId, actorId, actionType, payload });

    if (!result.success) {
      return jsonResponse({ success: false, error: result.error, diceResults: result.diceResults }, 400);
    }

    const { error: updateError } = await supabaseAdmin
      .from('battles')
      .update({ state_json: result.newState, status: result.newState.status ?? battle.status })
      .eq('id', battleId);
    if (updateError) return jsonResponse({ error: updateError.message }, 500);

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
    if (logError) return jsonResponse({ error: logError.message }, 500);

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
