export interface StatBarProps {
  current: number;
  max: number;
  type?: 'hp' | 'exp';
  label?: string;
  showValues?: boolean;
}

export function StatBar({
  current,
  max,
  type = 'hp',
  label,
  showValues = true,
}: StatBarProps) {
  const pct = max > 0 ? Math.min(100, (current / max) * 100) : 0;
  let fillClass = `stat-bar__fill--${type}`;
  if (type === 'hp') {
    if (pct <= 25) fillClass = 'stat-bar__fill--hp-critical';
    else if (pct <= 50) fillClass = 'stat-bar__fill--hp-warning';
  }

  return (
    <div>
      {label && (
        <div
          style={{
            fontSize: 10,
            fontFamily: 'var(--font-pixel)',
            marginBottom: 4,
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>{label}</span>
          {showValues && (
            <span style={{ fontFamily: 'var(--font-mono)' }}>
              {current}/{max}
            </span>
          )}
        </div>
      )}
      <div className="stat-bar">
        <div className={`stat-bar__fill ${fillClass}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
