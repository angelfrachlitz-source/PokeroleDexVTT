import type { ReactNode } from 'react';

export interface PixelWindowProps {
  title: string;
  children: ReactNode;
  onClose?: () => void;
  tabs?: { id: string; label: string }[];
  activeTab?: string;
  onTabChange?: (id: string) => void;
  className?: string;
}

export function PixelWindow({
  title,
  children,
  onClose,
  tabs,
  activeTab,
  onTabChange,
  className = '',
}: PixelWindowProps) {
  return (
    <div className={`pixel-window ${className}`}>
      <div className="pixel-window__titlebar">
        <span>{title}</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              background: '#e74c3c',
              border: '2px solid #2c3e50',
              color: 'white',
              width: 20,
              height: 20,
              cursor: 'pointer',
              fontSize: 10,
              lineHeight: 1,
            }}
          >
            X
          </button>
        )}
      </div>
      <div style={{ padding: 16 }}>{children}</div>
      {tabs && tabs.length > 0 && (
        <div
          style={{
            display: 'flex',
            gap: 4,
            padding: '8px 12px',
            borderTop: '2px solid var(--color-dark-border)',
          }}
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className="pixel-button pixel-button--default"
              style={{
                fontSize: 8,
                padding: '6px 10px',
                opacity: activeTab === tab.id ? 1 : 0.6,
              }}
              onClick={() => onTabChange?.(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
