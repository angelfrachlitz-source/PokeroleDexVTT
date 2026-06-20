import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { PixelWindow } from './PixelWindow.js';

export interface ModalProps {
  open: boolean;
  title: string;
  onClose?: () => void;
  children: ReactNode;
  /** Disable closing on overlay click / Escape (e.g. blocking flows). */
  dismissable?: boolean;
  width?: number | string;
  className?: string;
}

export function Modal({
  open,
  title,
  onClose,
  children,
  dismissable = true,
  width = 480,
  className = '',
}: ModalProps) {
  useEffect(() => {
    if (!open || !dismissable) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, dismissable, onClose]);

  if (!open) return null;

  return (
    <div
      className="pixel-overlay"
      onMouseDown={(e) => {
        if (dismissable && e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
    >
      <PixelWindow
        title={title}
        onClose={dismissable ? onClose : undefined}
        className={`pixel-modal ${className}`}
      >
        <div style={{ width }}>{children}</div>
      </PixelWindow>
    </div>
  );
}
