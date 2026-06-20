const TYPE_CLASS_MAP: Record<string, string> = {
  Normal: 'normal',
  Fire: 'fire',
  Water: 'water',
  Electric: 'electric',
  Grass: 'grass',
  Ice: 'ice',
  Fighting: 'fighting',
  Poison: 'poison',
  Ground: 'ground',
  Flying: 'flying',
  Psychic: 'psychic',
  Bug: 'bug',
  Rock: 'rock',
  Ghost: 'ghost',
  Dragon: 'dragon',
  Dark: 'dark',
  Steel: 'steel',
  Fairy: 'fairy',
};

export interface TypeBadgeProps {
  type: string;
}

export function TypeBadge({ type }: TypeBadgeProps) {
  if (!type) return null;
  const slug = TYPE_CLASS_MAP[type] ?? 'normal';
  return <span className={`type-badge type-badge--${slug}`}>{type}</span>;
}
