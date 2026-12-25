import React from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  full?: boolean;
  size?: 'md' | 'lg';
}

/**
 * One primary button per screen. Primary uses the theme accent.
 * Secondary is outlined, ghost is just text, danger is text and border only (never filled).
 */
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-signal text-signal-ink active:opacity-90',
  secondary: 'btn-glass border border-line text-ink active:bg-elevated',
  ghost: 'text-muted active:text-ink',
  danger: 'border border-danger/60 text-danger active:bg-danger/10',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  full = false,
  size = 'md',
  className = '',
  children,
  ...rest
}) => (
  <button
    type="button"
    className={`inline-flex items-center justify-center gap-2 rounded-[14px] px-4 py-2 font-semibold disabled:opacity-40 ${
      size === 'lg' ? 'min-h-14 text-base' : 'min-h-12 text-sm'
    } ${VARIANTS[variant]} ${full ? 'w-full' : ''} ${className}`}
    {...rest}
  >
    {children}
  </button>
);
