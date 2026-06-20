export interface ActionPipsProps {
  used: number;
  max?: number;
}

export function ActionPips({ used, max = 5 }: ActionPipsProps) {
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          className={`action-pip ${i < used ? 'action-pip--used' : 'action-pip--available'}`}
          title={`Action ${i + 1}`}
        />
      ))}
    </div>
  );
}
