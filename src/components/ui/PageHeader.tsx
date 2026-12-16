import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { navigate, RoutePath } from '../../router';

/** Title row for a page opened from a tab: a back arrow to where you came from, then the title. */
export const PageHeader: React.FC<{ title: string; back: RoutePath; right?: React.ReactNode }> = ({ title, back, right }) => (
  <header className="flex min-h-11 items-center gap-1">
    <button
      type="button"
      onClick={() => navigate(back)}
      aria-label="Back"
      className="-ml-2 flex h-11 w-11 items-center justify-center text-ink active:opacity-60"
    >
      <ChevronLeft className="h-6 w-6" />
    </button>
    <h1 className="title min-w-0 flex-1 truncate">{title}</h1>
    {right}
  </header>
);
