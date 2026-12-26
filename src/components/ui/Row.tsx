import React from 'react';

export const Row: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
  className = '',
  ...props
}) => (
  <button
    type="button"
    className={`flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left text-sm font-semibold active:bg-elevated ${className}`}
    {...props}
  />
);
