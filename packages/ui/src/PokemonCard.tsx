import type { ReactNode } from 'react';
import { TypeBadge } from './TypeBadge.js';

export interface PokemonCardProps {
  name: string;
  spriteUrl?: string;
  types?: string[];
  selected?: boolean;
  onClick?: () => void;
  footer?: ReactNode;
}

export function PokemonCard({
  name,
  spriteUrl,
  types = [],
  selected = false,
  onClick,
  footer,
}: PokemonCardProps) {
  const selectable = Boolean(onClick);
  return (
    <div
      className={[
        'pokemon-card',
        selectable ? 'pokemon-card--selectable' : '',
        selected ? 'pokemon-card--selected' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={onClick}
      role={selectable ? 'button' : undefined}
      tabIndex={selectable ? 0 : undefined}
      onKeyDown={(e) => {
        if (selectable && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      {spriteUrl ? (
        <img src={spriteUrl} alt={name} className="pokemon-card__sprite pixelated" />
      ) : (
        <div className="pokemon-card__sprite" />
      )}
      <div className="pokemon-card__name">{name}</div>
      {types.length > 0 && (
        <div style={{ display: 'flex', gap: 4, justifyContent: 'center', flexWrap: 'wrap' }}>
          {types.map((t) => (
            <TypeBadge key={t} type={t} />
          ))}
        </div>
      )}
      {footer}
    </div>
  );
}
