export interface AvatarProps {
  name?: string;
  src?: string;
  size?: number;
  className?: string;
}

export function Avatar({ name = '?', src, size = 40, className = '' }: AvatarProps) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <span
      className={`pixel-avatar ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(8, size / 3.5) }}
    >
      {src ? <img src={src} alt={name} className="pixelated" /> : initials}
    </span>
  );
}
