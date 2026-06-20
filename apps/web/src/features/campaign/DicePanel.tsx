import { useState } from 'react';
import { useTranslation } from '@pokeroledex/i18n';
import { DiceRollDisplay, PixelButton } from '@pokeroledex/ui';
import type { DiceRollResult } from '@pokeroledex/types';
import { rollDice } from './dice';

interface DicePanelProps {
  onRolled: (result: DiceRollResult, label: string) => void;
}

export function DicePanel({ onRolled }: DicePanelProps) {
  const { t } = useTranslation('campaign');
  const [pool, setPool] = useState(4);
  const [required, setRequired] = useState(1);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<DiceRollResult | null>(null);

  async function handleRoll() {
    setBusy(true);
    try {
      const label = `${pool}d6`;
      const result = await rollDice({ poolSize: pool, requiredSuccesses: required, label });
      setLast(result);
      onRolled(result, label);
    } finally {
      setBusy(false);
    }
  }

  const numStyle: React.CSSProperties = {
    width: 56,
    padding: '6px 8px',
    border: '2px solid var(--color-ink)',
    fontFamily: 'var(--font-mono)',
  };

  return (
    <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
        <label style={{ fontSize: 12 }}>
          {t('dice.pool')}
          <input
            type="number"
            min={1}
            max={20}
            value={pool}
            onChange={(e) => setPool(Math.max(1, Math.min(20, Number(e.target.value))))}
            style={{ ...numStyle, display: 'block', marginTop: 4 }}
          />
        </label>
        <label style={{ fontSize: 12 }}>
          ✓
          <input
            type="number"
            min={1}
            max={10}
            value={required}
            onChange={(e) => setRequired(Math.max(1, Math.min(10, Number(e.target.value))))}
            style={{ ...numStyle, display: 'block', marginTop: 4 }}
          />
        </label>
        <PixelButton variant="pokemon" onClick={handleRoll} disabled={busy}>
          {busy ? t('dice.rolling') : t('dice.roll')}
        </PixelButton>
      </div>
      {last && <DiceRollDisplay result={last} />}
    </div>
  );
}
