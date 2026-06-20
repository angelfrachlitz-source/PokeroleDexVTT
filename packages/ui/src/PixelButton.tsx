import type { ButtonHTMLAttributes } from 'react';

export type PixelButtonVariant = 'fight' | 'bag' | 'pokemon' | 'run' | 'default';

export interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PixelButtonVariant;
}

export function PixelButton({
  variant = 'default',
  className = '',
  children,
  ...props
}: PixelButtonProps) {
  return (
    <button
      type="button"
      className={`pixel-button pixel-button--${variant} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
