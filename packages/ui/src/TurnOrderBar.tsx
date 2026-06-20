import { Avatar } from './Avatar.js';

export interface TurnOrderEntry {
  id: string;
  name: string;
  spriteUrl?: string;
  fainted?: boolean;
}

export interface TurnOrderBarProps {
  entries: TurnOrderEntry[];
  activeId?: string;
}

export function TurnOrderBar({ entries, activeId }: TurnOrderBarProps) {
  return (
    <div className="turn-order-bar">
      {entries.map((e) => (
        <div
          key={e.id}
          className={[
            'turn-order-item',
            e.id === activeId ? 'turn-order-item--active' : '',
            e.fainted ? 'turn-order-item--fainted' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <Avatar name={e.name} src={e.spriteUrl} size={32} />
          <span className="turn-order-item__name">{e.name}</span>
        </div>
      ))}
    </div>
  );
}
