import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@pokeroledex/i18n';
import { Modal, PixelButton } from '@pokeroledex/ui';
import { useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { isSupabaseConfigured } from '../../lib/supabase';
import type { MapToken } from '../campaign/api';
import { useBattle } from './useBattle';
import { BattleSetup } from './BattleSetup';
import { BattleOverlay } from './BattleOverlay';
import { fetchActiveBattle } from './battleApi';

interface BattleContainerProps {
  campaignId: string;
  mapId: string | null;
  isGm: boolean;
  tokens: MapToken[];
}

export function BattleContainer({ campaignId, mapId, isGm }: BattleContainerProps) {
  const { t } = useTranslation('campaign');
  const { user } = useAuth();
  const [setupOpen, setSetupOpen] = useState(false);
  const { state, battleId, log, busy, start, attach, act, reset } = useBattle(campaignId, mapId);

  // Discover an active battle so players (and reloading GMs) auto-join.
  const activeQuery = useQuery({
    queryKey: ['activeBattle', campaignId],
    queryFn: () => fetchActiveBattle(campaignId),
    enabled: isSupabaseConfigured && !battleId,
    refetchInterval: state ? false : 4000,
  });

  useEffect(() => {
    if (!battleId && activeQuery.data) {
      attach(activeQuery.data.id, activeQuery.data.state);
    }
  }, [activeQuery.data, battleId, attach]);

  async function handleStart(combatants: Parameters<typeof start>[0], background: string) {
    setSetupOpen(false);
    await start(combatants, background);
  }

  return (
    <>
      {isGm && !state && (
        <PixelButton variant="fight" onClick={() => setSetupOpen(true)}>
          {t('map.startBattle')}
        </PixelButton>
      )}

      <Modal open={setupOpen} title={t('map.startBattle')} onClose={() => setSetupOpen(false)} width="auto">
        <BattleSetup onStart={handleStart} onCancel={() => setSetupOpen(false)} />
      </Modal>

      {state && (
        <BattleOverlay
          state={state}
          log={log}
          busy={busy}
          isGm={isGm}
          userId={user?.id ?? ''}
          onAct={(actorId, actionType, payload) =>
            act(actorId, actionType as Parameters<typeof act>[1], payload)
          }
          onClose={reset}
        />
      )}
    </>
  );
}
