import { createPortal } from 'react-dom';
import React from 'react';

interface SheetProps {
  label: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const Sheet: React.FC<SheetProps> = ({ label, onClose, children }) => createPortal(
  <div
    className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/60"
    onClick={onClose}
  >
    <div
      role="dialog"
      aria-label={label}
      className="anim-sheet max-h-[85dvh] w-full max-w-[480px] overflow-y-auto overscroll-contain rounded-t-[20px] border-t border-line bg-surface p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      onClick={(event) => event.stopPropagation()}
    >
      <div aria-hidden="true" className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
      {children}
    </div>
  </div>,
  document.body,
);
