import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from '@pokeroledex/i18n';
import type { BattleState, Combatant } from '@pokeroledex/types';
import {
  ActionPips,
  PixelButton,
  StatBar,
  StatusIcon,
  TurnOrderBar,
} from '@pokeroledex/ui';
import { gameData } from './generator';
import { toMoveSpec } from './moveSpec';

interface BattleOverlayProps {
  state: BattleState;
  log: string[];
  busy: boolean;
  isGm: boolean;
  userId: string;
  onAct: (actorId: string, actionType: string, payload?: Record<string, unknown>) => void;
  onClose: () => void;
}

function CombatantCard({
  c,
  selected,
  onSelect,
  selectable,
}: {
  c: Combatant;
  selected: boolean;
  onSelect?: () => void;
  selectable: boolean;
}) {
  return (
    <div
      onClick={onSelect}
      style={{
        background: 'rgba(245,240,225,0.95)',
        border: `3px solid ${selected ? 'var(--color-bag-orange)' : 'var(--color-ink)'}`,
        padding: 8,
        width: 150,
        cursor: selectable ? 'pointer' : 'default',
        opacity: c.isFainted ? 0.45 : 1,
        filter: c.isFainted ? 'grayscale(1)' : 'none',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontFamily: 'var(--font-pixel)', fontSize: 8 }}>{c.name}</span>
        <span style={{ fontFamily: 'var(--font-pixel)', fontSize: 7, color: '#777' }}>{c.rank}</span>
      </div>
      {c.spriteUrl && (
        <img
          src={c.spriteUrl}
          alt={c.name}
          className="pixelated"
          style={{ width: 64, height: 64, display: 'block', margin: '4px auto', objectFit: 'contain' }}
        />
      )}
      <StatBar current={c.hp.current} max={c.hp.max} type="hp" label="HP" />
      <div style={{ display: 'flex', gap: 4, marginTop: 4, flexWrap: 'wrap' }}>
        {c.ailments.map((a) => (
          <StatusIcon key={a.type} status={a.type} />
        ))}
      </div>
      <div style={{ marginTop: 4 }}>
        <ActionPips used={c.actionsUsed} max={5} />
      </div>
    </div>
  );
}

export function BattleOverlay({ state, log, busy, isGm, userId, onAct, onClose }: BattleOverlayProps) {
  const { t } = useTranslation('battle');
  const { t: tc } = useTranslation('common');
  const [selectedActorId, setSelectedActorId] = useState<string | null>(null);
  const [menu, setMenu] = useState<'root' | 'fight'>('root');
  const [pendingMoveName, setPendingMoveName] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const allies = state.combatants.filter((c) => c.side === 'ally');
  const enemies = state.combatants.filter((c) => c.side === 'enemy');

  const canControl = (c: Combatant) => isGm || c.ownerId === userId;

  const controllable = useMemo(
    () => state.combatants.filter((c) => !c.isFainted && canControl(c)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.combatants, isGm, userId],
  );

  useEffect(() => {
    if (!selectedActorId || !state.combatants.some((c) => c.id === selectedActorId && !c.isFainted)) {
      setSelectedActorId(controllable[0]?.id ?? null);
    }
  }, [controllable, selectedActorId, state.combatants]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [log]);

  const actor = state.combatants.find((c) => c.id === selectedActorId) ?? null;
  const reactionTarget = state.reactionTargetId
    ? state.combatants.find((c) => c.id === state.reactionTargetId)
    : null;
  const ended = state.status === 'ended';
  const victory = ended && enemies.every((c) => c.isFainted);

  const moveSpecs = useMemo(() => {
    if (!actor?.moves) return [];
    return actor.moves
      .map((name) => gameData.getMoveByName(name))
      .filter((m): m is NonNullable<typeof m> => Boolean(m))
      .map((m) => ({ move: m, spec: toMoveSpec(m) }));
  }, [actor]);

  function handleMoveTarget(targetId: string) {
    if (!actor || !pendingMoveName) return;
    const entry = moveSpecs.find((m) => m.move.Name === pendingMoveName);
    if (!entry) return;
    onAct(actor.id, 'move', { move: entry.spec, targetId });
    setPendingMoveName(null);
    setMenu('root');
  }

  const showReaction =
    state.phase === 'reaction' && reactionTarget && (isGm || canControl(reactionTarget));

  return (
    <div className="pixel-overlay scanlines" style={{ padding: 0, alignItems: 'stretch' }}>
      <div className={`battle-bg battle-bg--${state.background}`} />
      <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 14px' }}>
          <span style={{ fontFamily: 'var(--font-pixel)', fontSize: 12, color: '#fff', textShadow: '2px 2px 0 #000' }}>
            {t('round', { n: state.round })}
          </span>
          {state.weather && (
            <span style={{ color: '#fff', fontSize: 12 }}>{t('weather')}: {state.weather}</span>
          )}
          <div style={{ marginLeft: 'auto' }}>
            <PixelButton variant="run" onClick={onClose}>
              {ended ? tc('close') : t('actions.run')}
            </PixelButton>
          </div>
        </div>

        <div style={{ padding: '0 14px' }}>
          <TurnOrderBar
            entries={state.initiativeQueue.map((id) => {
              const c = state.combatants.find((x) => x.id === id)!;
              return { id, name: c?.name ?? '?', spriteUrl: c?.spriteUrl, fainted: c?.isFainted };
            })}
            activeId={selectedActorId ?? undefined}
          />
        </div>

        {/* Battlefield */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 16, minHeight: 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {allies.map((c) => (
              <CombatantCard
                key={c.id}
                c={c}
                selected={c.id === selectedActorId}
                selectable={!c.isFainted && canControl(c)}
                onSelect={() => !c.isFainted && canControl(c) && setSelectedActorId(c.id)}
              />
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {enemies.map((c) => (
              <CombatantCard
                key={c.id}
                c={c}
                selected={c.id === selectedActorId}
                selectable={!c.isFainted && (isGm || canControl(c))}
                onSelect={() => {
                  if (pendingMoveName && !c.isFainted) handleMoveTarget(c.id);
                  else if (isGm && !c.isFainted) setSelectedActorId(c.id);
                }}
              />
            ))}
          </div>
        </div>

        {/* Bottom control bar */}
        <div
          style={{
            background: 'rgba(22,33,62,0.95)',
            borderTop: '3px solid var(--color-ink)',
            padding: 12,
            display: 'flex',
            gap: 16,
            minHeight: 150,
          }}
        >
          {/* Actions / messages */}
          <div style={{ flex: 1 }}>
            {ended ? (
              <div style={{ fontFamily: 'var(--font-pixel)', fontSize: 18, color: victory ? '#5cb85c' : '#e74c3c' }}>
                {victory ? t('victory') : t('defeat')}
              </div>
            ) : showReaction && reactionTarget ? (
              <div>
                <div style={{ color: '#fff', marginBottom: 8 }}>
                  {t('reactionWindow')} — {reactionTarget.name}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <PixelButton variant="run" disabled={busy} onClick={() => onAct(reactionTarget.id, 'evade')}>
                    {t('evade')}
                  </PixelButton>
                  <PixelButton variant="fight" disabled={busy} onClick={() => onAct(reactionTarget.id, 'clash')}>
                    {t('clash')}
                  </PixelButton>
                  <PixelButton variant="default" disabled={busy} onClick={() => onAct(reactionTarget.id, 'pass_reaction')}>
                    {tc('confirm')}
                  </PixelButton>
                </div>
              </div>
            ) : pendingMoveName ? (
              <div style={{ color: '#fff' }}>
                {t('chooseMove')}: <strong>{pendingMoveName}</strong> → {t('accuracy')} target
                <div style={{ marginTop: 8 }}>
                  <PixelButton variant="default" onClick={() => setPendingMoveName(null)}>
                    {tc('back')}
                  </PixelButton>
                </div>
              </div>
            ) : menu === 'fight' && actor ? (
              <div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {moveSpecs.map(({ move }) => {
                    const used = actor.movesUsedThisRound.includes(move.Name);
                    return (
                      <button
                        key={move._id}
                        type="button"
                        disabled={used || busy}
                        onClick={() => setPendingMoveName(move.Name)}
                        style={{
                          padding: '6px 10px',
                          border: '2px solid var(--color-ink)',
                          background: used ? '#999' : 'var(--color-cream)',
                          cursor: used ? 'not-allowed' : 'pointer',
                          fontSize: 12,
                        }}
                      >
                        {move.Name} <span style={{ opacity: 0.6 }}>({move.Type})</span>
                      </button>
                    );
                  })}
                </div>
                <div style={{ marginTop: 8 }}>
                  <PixelButton variant="default" onClick={() => setMenu('root')}>
                    {tc('back')}
                  </PixelButton>
                </div>
              </div>
            ) : actor ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, maxWidth: 320 }}>
                <PixelButton variant="fight" disabled={busy || actor.actionsUsed >= 5} onClick={() => setMenu('fight')}>
                  {t('actions.fight')}
                </PixelButton>
                <PixelButton variant="bag" disabled={busy} onClick={() => onAct(actor.id, 'item')}>
                  {t('actions.bag')}
                </PixelButton>
                <PixelButton variant="pokemon" disabled={busy} onClick={() => onAct(actor.id, 'switch')}>
                  {t('actions.pokemon')}
                </PixelButton>
                <PixelButton variant="run" disabled={busy} onClick={onClose}>
                  {t('actions.run')}
                </PixelButton>
              </div>
            ) : (
              <div style={{ color: '#cbd2e0' }}>—</div>
            )}

            {isGm && !ended && !showReaction && (
              <div style={{ marginTop: 10 }}>
                <PixelButton variant="default" disabled={busy} onClick={() => onAct(actor?.id ?? 'gm', 'end_round')}>
                  {t('endRound')}
                </PixelButton>
              </div>
            )}
          </div>

          {/* Log */}
          <div
            ref={logRef}
            style={{
              width: 260,
              background: 'rgba(0,0,0,0.35)',
              border: '2px solid var(--color-ink)',
              padding: 8,
              overflowY: 'auto',
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              color: '#e8edf5',
            }}
          >
            <div style={{ fontFamily: 'var(--font-pixel)', fontSize: 8, color: '#f8d030', marginBottom: 6 }}>
              {t('log')}
            </div>
            {log.slice(-30).map((line, i) => (
              <div key={i} style={{ marginBottom: 2 }}>
                › {line}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
