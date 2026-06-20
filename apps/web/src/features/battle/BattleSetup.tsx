import { useMemo, useState } from 'react';
import { useTranslation } from '@pokeroledex/i18n';
import type { Combatant, PokedexEntry, Rank } from '@pokeroledex/types';
import { PixelButton, PokemonCard, Tabs } from '@pokeroledex/ui';
import { buildCombatant, generateRandomCombatant, searchSpecies } from './generator';

const RANKS: Rank[] = ['Starter', 'Rookie', 'Standard', 'Advanced', 'Expert', 'Ace', 'Master', 'Champion'];
const BACKGROUNDS = ['mountain', 'field', 'city', 'cave'] as const;

interface BattleSetupProps {
  onStart: (combatants: Combatant[], background: string) => void;
  onCancel: () => void;
}

export function BattleSetup({ onStart, onCancel }: BattleSetupProps) {
  const { t } = useTranslation('battle');
  const { t: tc } = useTranslation('common');
  const [background, setBackground] = useState<string>('field');
  const [rank, setRank] = useState<Rank>('Starter');
  const [allies, setAllies] = useState<Combatant[]>([]);
  const [enemies, setEnemies] = useState<Combatant[]>([]);
  const [side, setSide] = useState<'ally' | 'enemy'>('enemy');
  const [query, setQuery] = useState('');

  const results = useMemo(() => searchSpecies(query, 12), [query]);

  function add(list: 'ally' | 'enemy', combatant: Combatant) {
    if (list === 'ally') setAllies((a) => [...a, combatant]);
    else setEnemies((e) => [...e, combatant]);
  }

  function addRandom() {
    add(side, generateRandomCombatant(rank, side).combatant);
  }

  function addSpecies(entry: PokedexEntry) {
    add(side, buildCombatant(entry, rank, side).combatant);
  }

  function remove(list: 'ally' | 'enemy', id: string) {
    if (list === 'ally') setAllies((a) => a.filter((c) => c.id !== id));
    else setEnemies((e) => e.filter((c) => c.id !== id));
  }

  const canStart = allies.length > 0 && enemies.length > 0;

  const selectStyle: React.CSSProperties = {
    padding: '6px 8px',
    border: '2px solid var(--color-ink)',
    fontFamily: 'var(--font-body)',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: 720, maxWidth: '100%' }}>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <label style={{ fontSize: 13 }}>
          {t('setup.background')}{' '}
          <select value={background} onChange={(e) => setBackground(e.target.value)} style={selectStyle}>
            {BACKGROUNDS.map((b) => (
              <option key={b} value={b}>
                {t(`setup.backgrounds.${b}`)}
              </option>
            ))}
          </select>
        </label>
        <label style={{ fontSize: 13 }}>
          {t('generator.rank')}{' '}
          <select value={rank} onChange={(e) => setRank(e.target.value as Rank)} style={selectStyle}>
            {RANKS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <Tabs
          tabs={[
            { id: 'enemy', label: t('setup.enemies') },
            { id: 'ally', label: t('setup.allies') },
          ]}
          activeTab={side}
          onChange={(s) => setSide(s as 'ally' | 'enemy')}
        />
      </div>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <PixelButton variant="bag" onClick={addRandom}>
          {t('generator.random')}
        </PixelButton>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('generator.species')}
          style={{ ...selectStyle, flex: 1 }}
        />
      </div>

      {query && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', maxHeight: 150, overflowY: 'auto' }}>
          {results.map((entry) => (
            <button
              key={entry._id}
              type="button"
              onClick={() => addSpecies(entry)}
              style={{
                padding: '4px 8px',
                border: '2px solid var(--color-ink)',
                background: 'var(--color-cream)',
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              + {entry.Name}
            </button>
          ))}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {(['ally', 'enemy'] as const).map((list) => (
          <div key={list}>
            <div style={{ fontFamily: 'var(--font-pixel)', fontSize: 9, marginBottom: 6 }}>
              {list === 'ally' ? t('setup.allies') : t('setup.enemies')}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(list === 'ally' ? allies : enemies).map((c) => (
                <div key={c.id} style={{ width: 96 }}>
                  <PokemonCard
                    name={c.name}
                    spriteUrl={c.spriteUrl}
                    types={c.types}
                    onClick={() => remove(list, c.id)}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <PixelButton variant="default" onClick={onCancel}>
          {tc('cancel')}
        </PixelButton>
        <PixelButton variant="pokemon" disabled={!canStart} onClick={() => onStart([...allies, ...enemies], background)}>
          {t('setup.start')}
        </PixelButton>
      </div>
    </div>
  );
}
