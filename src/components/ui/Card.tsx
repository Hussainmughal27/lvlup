import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLElement> {
  highlight?: boolean;
  compact?: boolean;
}

export const Card: React.FC<CardProps> = ({
  highlight = false,
  compact = false,
  className = '',
  children,
  ...rest
}) => (
  <section
    className={`rounded-3xl border bg-surface [box-shadow:var(--card-shadow)] ${compact ? 'p-3' : 'p-4'} ${
      highlight ? 'border-accent/50' : 'border-line'
    } ${className}`}
    {...rest}
  >
    {children}
  </section>
);

export const SectionTitle: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <h2 className="section-label">
    {children}
  </h2>
);
