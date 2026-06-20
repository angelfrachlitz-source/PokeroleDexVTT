import { useCallback, useEffect, useRef, useState } from 'react';
import type { BattleState, Combatant } from '@pokeroledex/types';
import type { BattleActionType } from '@pokeroledex/rules-engine';
import { createInitialBattleState } from '@pokeroledex/rules-engine';
import { supabase } from '../../lib/supabase';
import { createBattleRow, dispatchAction } from './battleApi';

export interface UseBattle {
  state: BattleState | null;
  battleId: string | null;
  log: string[];
  busy: boolean;
  start: (combatants: Combatant[], background: string) => Promise<void>;
  attach: (battleId: string, state: BattleState) => void;
  act: (actorId: string, actionType: BattleActionType, payload?: Record<string, unknown>) => Promise<void>;
  reset: () => void;
}

export function useBattle(campaignId: string, mapId: string | null): UseBattle {
  const [state, setState] = useState<BattleState | null>(null);
  const [battleId, setBattleId] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const stateRef = useRef<BattleState | null>(null);
  stateRef.current = state;

  const start = useCallback(
    async (combatants: Combatant[], background: string) => {
      const initial: BattleState = { ...createInitialBattleState(background), combatants, status: 'setup' };
      setBusy(true);
      try {
        let id: string | null = null;
        if (supabase) id = await createBattleRow(campaignId, mapId, background, initial);
        setBattleId(id);
        setState(initial);
        // Immediately roll initiative to begin.
        const { newState, message } = await dispatchAction(id, initial, {
          actorId: combatants[0]?.id ?? 'gm',
          actionType: 'roll_initiative',
          payload: {},
        });
        setState(newState);
        setLog((l) => [...l, message]);
      } finally {
        setBusy(false);
      }
    },
    [campaignId, mapId],
  );

  const act = useCallback(
    async (actorId: string, actionType: BattleActionType, payload: Record<string, unknown> = {}) => {
      const current = stateRef.current;
      if (!current) return;
      setBusy(true);
      try {
        const { newState, message } = await dispatchAction(battleId, current, { actorId, actionType, payload });
        setState(newState);
        if (message) setLog((l) => [...l, message]);
      } finally {
        setBusy(false);
      }
    },
    [battleId],
  );

  const attach = useCallback((id: string, incoming: BattleState) => {
    setBattleId(id);
    setState(incoming);
  }, []);

  const reset = useCallback(() => {
    setState(null);
    setBattleId(null);
    setLog([]);
  }, []);

  // Subscribe to server-side battle updates so every client stays in sync.
  useEffect(() => {
    if (!supabase || !battleId) return;
    const channel = supabase
      .channel(`battle:${battleId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'battles', filter: `id=eq.${battleId}` },
        (payload) => {
          const row = payload.new as { state_json: BattleState };
          if (row.state_json) setState(row.state_json);
        },
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'battle_log', filter: `battle_id=eq.${battleId}` },
        (payload) => {
          const row = payload.new as { message: string };
          if (row.message) setLog((l) => [...l, row.message]);
        },
      )
      .subscribe();
    return () => {
      supabase?.removeChannel(channel);
    };
  }, [battleId]);

  return { state, battleId, log, busy, start, attach, act, reset };
}
