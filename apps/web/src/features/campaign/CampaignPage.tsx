import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@pokeroledex/i18n';
import { IconButton, PixelButton, Spinner, Tabs, useToast } from '@pokeroledex/ui';
import type { DiceRollResult } from '@pokeroledex/types';
import { useAuth } from '../auth/AuthProvider';
import { LocaleSwitcher } from '../../components/LocaleSwitcher';
import { BattleContainer } from '../battle/BattleContainer';
import {
  createMap,
  createToken,
  deleteToken,
  getCampaign,
  getMembers,
  listMaps,
  listMessages,
  listTokens,
  sendMessage,
  setActiveMap,
  updateTokenPosition,
  uploadMapImage,
  type MapRow,
  type MapToken,
  type MessageRow,
} from './api';
import { VttMap } from './VttMap';
import { ChatPanel } from './ChatPanel';
import { DicePanel } from './DicePanel';
import { useCampaignRealtime } from './useCampaignRealtime';

export function CampaignPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation('campaign');
  const { t: tc } = useTranslation('common');
  const toast = useToast();
  const { user } = useAuth();

  const [tokens, setTokens] = useState<MapToken[]>([]);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [maps, setMaps] = useState<MapRow[]>([]);
  const [sideTab, setSideTab] = useState('chat');
  const fileRef = useRef<HTMLInputElement>(null);
  const ensuredTokenRef = useRef(false);

  const campaignQuery = useQuery({ queryKey: ['campaign', id], queryFn: () => getCampaign(id!), enabled: !!id });
  const membersQuery = useQuery({ queryKey: ['members', id], queryFn: () => getMembers(id!), enabled: !!id });

  const isGm = campaignQuery.data?.gm_id === user?.id;
  const activeMap = useMemo(() => maps.find((m) => m.is_active) ?? null, [maps]);

  const refreshMaps = useCallback(async () => {
    if (!id) return;
    setMaps(await listMaps(id));
  }, [id]);

  const refreshTokens = useCallback(async () => {
    if (!activeMap) {
      setTokens([]);
      return;
    }
    setTokens(await listTokens(activeMap.id));
  }, [activeMap]);

  useEffect(() => {
    if (id) {
      refreshMaps();
      listMessages(id).then(setMessages).catch(() => undefined);
    }
  }, [id, refreshMaps]);

  useEffect(() => {
    refreshTokens();
  }, [refreshTokens]);

  // Auto-create a trainer token for the current member on the active map.
  useEffect(() => {
    if (!activeMap || !user || ensuredTokenRef.current) return;
    const owned = tokens.some((tk) => tk.owner_id === user.id && tk.type === 'trainer');
    if (!owned && tokens.length >= 0) {
      ensuredTokenRef.current = true;
      createToken({
        map_id: activeMap.id,
        owner_id: user.id,
        type: 'trainer',
        label: user.username,
        x: 0,
        y: 0,
      })
        .then(() => refreshTokens())
        .catch(() => {
          ensuredTokenRef.current = false;
        });
    }
  }, [activeMap, user, tokens, refreshTokens]);

  useEffect(() => {
    ensuredTokenRef.current = false;
  }, [activeMap?.id]);

  useCampaignRealtime(id, {
    onTokenChange: (token, event) => {
      if (!activeMap || token.map_id !== activeMap.id) return;
      setTokens((prev) => {
        if (event === 'DELETE') return prev.filter((p) => p.id !== token.id);
        const exists = prev.some((p) => p.id === token.id);
        return exists ? prev.map((p) => (p.id === token.id ? token : p)) : [...prev, token];
      });
    },
    onMessage: (m) => setMessages((prev) => (prev.some((p) => p.id === m.id) ? prev : [...prev, m])),
  });

  const memberNames = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of membersQuery.data ?? []) map[m.user_id] = m.username ?? '?';
    return map;
  }, [membersQuery.data]);

  function canMove(token: MapToken) {
    return isGm || token.owner_id === user?.id;
  }

  function handleTokenMove(tokenId: string, x: number, y: number) {
    setTokens((prev) => prev.map((p) => (p.id === tokenId ? { ...p, x, y } : p)));
    updateTokenPosition(tokenId, x, y).catch(() => toast.notify(tc('error'), 'error'));
  }

  function handleSend(content: string) {
    if (!id || !user) return;
    const optimistic: MessageRow = {
      id: `tmp-${Date.now()}`,
      campaign_id: id,
      user_id: user.id,
      content,
      type: 'chat',
      meta_json: {},
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    sendMessage(id, user.id, content).catch(() => toast.notify(tc('error'), 'error'));
  }

  function handleRolled(result: DiceRollResult, label: string) {
    if (!id || !user) return;
    const content = `${label}: ${result.successes}/${result.requiredSuccesses} ✓${
      result.isCriticalHit ? ' CRIT!' : ''
    }`;
    sendMessage(id, user.id, content, 'roll', { faces: result.faces }).catch(() => undefined);
  }

  async function handleUploadMap(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !id) return;
    try {
      const url = await uploadMapImage(id, file);
      await createMap(id, file.name.replace(/\.[^.]+$/, ''), url);
      await refreshMaps();
      toast.notify(tc('save'), 'success');
    } catch {
      toast.notify(tc('error'), 'error');
    }
    if (fileRef.current) fileRef.current.value = '';
  }

  async function handleAddToken() {
    if (!activeMap) return;
    await createToken({
      map_id: activeMap.id,
      owner_id: null,
      type: 'npc',
      label: 'NPC',
      x: 1,
      y: 1,
    });
    await refreshTokens();
  }

  async function handleSwitchMap(mapId: string) {
    if (!id) return;
    await setActiveMap(id, mapId);
    await refreshMaps();
  }

  if (campaignQuery.isLoading) {
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
        <Spinner size={32} />
      </div>
    );
  }

  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
      {/* Top bar */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 14px',
          background: 'var(--color-night-2, #16213e)',
          borderBottom: '3px solid var(--color-ink)',
        }}
      >
        <IconButton label={tc('back')} onClick={() => navigate('/campaign')}>
          ←
        </IconButton>
        <span style={{ fontFamily: 'var(--font-pixel)', fontSize: 12, color: '#fff' }}>
          {campaignQuery.data?.name}
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#f8d030' }}>
          {t('inviteCode')}: {campaignQuery.data?.invite_code}
        </span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12, color: '#cbd2e0' }}>
            {isGm ? t('roleGm') : t('rolePlayer')}
          </span>
          <LocaleSwitcher />
        </div>
      </header>

      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        {/* Map area */}
        <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
          {activeMap ? (
            <VttMap
              map={activeMap}
              tokens={tokens}
              canMove={canMove}
              onTokenMove={handleTokenMove}
            />
          ) : (
            <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
              <p style={{ color: '#cbd2e0' }}>{t('map.noMap')}</p>
            </div>
          )}

          {/* GM panel overlay */}
          {isGm && (
            <div
              style={{
                position: 'absolute',
                top: 12,
                left: 12,
                background: 'rgba(22,33,62,0.92)',
                border: '3px solid var(--color-ink)',
                padding: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                maxWidth: 220,
              }}
            >
              <span style={{ fontFamily: 'var(--font-pixel)', fontSize: 9, color: '#f8d030' }}>
                {t('map.gmPanel')}
              </span>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleUploadMap}
                style={{ display: 'none' }}
              />
              <PixelButton variant="bag" onClick={() => fileRef.current?.click()}>
                {t('map.upload')}
              </PixelButton>
              {maps.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {maps.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSwitchMap(m.id)}
                      style={{
                        textAlign: 'left',
                        padding: '4px 6px',
                        fontSize: 12,
                        border: '2px solid var(--color-ink)',
                        background: m.is_active ? 'var(--color-menu-blue)' : 'var(--color-cream)',
                        color: m.is_active ? '#fff' : 'var(--color-ink)',
                        cursor: 'pointer',
                      }}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              )}
              {activeMap && (
                <PixelButton variant="default" onClick={handleAddToken}>
                  {t('map.addToken')}
                </PixelButton>
              )}
              <BattleContainer
                campaignId={id!}
                mapId={activeMap?.id ?? null}
                isGm={isGm}
                tokens={tokens}
              />
            </div>
          )}

          {!isGm && (
            <div style={{ position: 'absolute', bottom: 12, left: 12 }}>
              <BattleContainer
                campaignId={id!}
                mapId={activeMap?.id ?? null}
                isGm={isGm}
                tokens={tokens}
              />
            </div>
          )}
        </div>

        {/* Side panel */}
        <aside
          style={{
            width: 320,
            display: 'flex',
            flexDirection: 'column',
            background: 'var(--color-cream)',
            borderLeft: '3px solid var(--color-ink)',
            minHeight: 0,
          }}
        >
          <Tabs
            tabs={[
              { id: 'chat', label: t('chat.title') },
              { id: 'dice', label: t('dice.title') },
            ]}
            activeTab={sideTab}
            onChange={setSideTab}
          />
          <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            {sideTab === 'chat' ? (
              <ChatPanel messages={messages} memberNames={memberNames} onSend={handleSend} />
            ) : (
              <DicePanel onRolled={handleRolled} />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
