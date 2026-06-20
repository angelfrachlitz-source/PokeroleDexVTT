import { useEffect } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase';
import type { MapToken, MessageRow } from './api';

interface Handlers {
  onTokenChange?: (token: MapToken, event: 'INSERT' | 'UPDATE' | 'DELETE') => void;
  onMessage?: (message: MessageRow) => void;
  onBattleChange?: () => void;
}

/**
 * Subscribes to postgres_changes for a campaign: token movements, chat messages
 * and battle state. See doc/10-realtime-protocol.md.
 */
export function useCampaignRealtime(campaignId: string | undefined, handlers: Handlers) {
  useEffect(() => {
    if (!supabase || !campaignId) return;

    const channel: RealtimeChannel = supabase
      .channel(`campaign:${campaignId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'map_tokens' },
        (payload) => {
          const row = (payload.new ?? payload.old) as MapToken;
          handlers.onTokenChange?.(row, payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE');
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `campaign_id=eq.${campaignId}`,
        },
        (payload) => handlers.onMessage?.(payload.new as MessageRow),
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'battles',
          filter: `campaign_id=eq.${campaignId}`,
        },
        () => handlers.onBattleChange?.(),
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignId]);
}
