const STATUS_SLUGS = [
  'burn',
  'poison',
  'paralysis',
  'freeze',
  'sleep',
  'confused',
  'flinch',
] as const;

export type StatusAilment = (typeof STATUS_SLUGS)[number];

const STATUS_ABBR: Record<string, string> = {
  burn: 'BRN',
  poison: 'PSN',
  paralysis: 'PAR',
  freeze: 'FRZ',
  sleep: 'SLP',
  confused: 'CNF',
  flinch: 'FLN',
};

export interface StatusIconProps {
  status: string;
}

export function StatusIcon({ status }: StatusIconProps) {
  const slug = (STATUS_SLUGS as readonly string[]).includes(status) ? status : 'default';
  const label = STATUS_ABBR[status] ?? status.slice(0, 3).toUpperCase();
  return (
    <span className={`status-icon status-icon--${slug}`} title={status}>
      {label}
    </span>
  );
}
