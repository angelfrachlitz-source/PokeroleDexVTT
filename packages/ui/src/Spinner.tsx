export interface SpinnerProps {
  size?: number;
  label?: string;
}

export function Spinner({ size = 24, label }: SpinnerProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div
        className="pixel-spinner"
        style={{ width: size, height: size }}
        role="status"
        aria-label={label ?? 'Loading'}
      />
      {label && (
        <span style={{ fontFamily: 'var(--font-pixel)', fontSize: 9, color: 'var(--color-cream)' }}>
          {label}
        </span>
      )}
    </div>
  );
}
