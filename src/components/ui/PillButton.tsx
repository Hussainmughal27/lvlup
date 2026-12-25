import React from 'react';
import { ChevronsRight } from 'lucide-react';

interface PillButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

/**
 * The main call to action: a filled pill with double chevrons. On hover (or press) it
 * flips to an outline, so the button always answers the finger.
 */
export const PillButton: React.FC<PillButtonProps> = ({ children, className = '', ...rest }) => (
  <button
    type="button"
    {...rest}
    className={`group flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-accent bg-accent px-6 py-3 text-base font-semibold text-accent-ink transition-colors duration-200 hover:bg-transparent hover:text-accent active:bg-transparent active:text-accent ${className}`}
  >
    {children}
    <ChevronsRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5 group-active:translate-x-1" />
  </button>
);
