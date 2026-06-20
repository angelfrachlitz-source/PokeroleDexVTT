import type { DiceRollResult } from '@pokeroledex/types';

export interface DiceRollDisplayProps {
  result: DiceRollResult;
  label?: string;
}

export function DiceRollDisplay({ result, label }: DiceRollDisplayProps) {
  return (
    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>
      {label && <div style={{ marginBottom: 4, fontWeight: 600 }}>{label}</div>}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {result.faces.map((face, i) => (
          <span
            key={i}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 28,
              height: 28,
              border: '2px solid var(--color-dark-border)',
              background: face >= 4 ? '#78c850' : '#f5f0e1',
              fontWeight: 'bold',
            }}
          >
            {face}
          </span>
        ))}
      </div>
      <div style={{ marginTop: 6 }}>
        <span style={{ color: result.isSuccess ? '#5cb85c' : '#e74c3c' }}>
          {result.successes}/{result.requiredSuccesses} successi
        </span>
        {result.isCriticalHit && (
          <span style={{ marginLeft: 8, color: '#f39c12' }}>CRIT!</span>
        )}
        {result.isCriticalFail && (
          <span style={{ marginLeft: 8, color: '#e74c3c' }}>CRIT FAIL!</span>
        )}
      </div>
    </div>
  );
}
