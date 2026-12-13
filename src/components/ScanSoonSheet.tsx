import React from 'react';
import { ScanLine, X } from 'lucide-react';

/** Shown when someone taps "Scan". The feature is planned for a paid plan and does not exist yet, so it says so. */
export const ScanSoonSheet: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div
    className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
    onClick={onClose}
  >
    <div
      className="anim-sheet w-full max-w-[480px] rounded-t-[20px] border-t border-line bg-surface p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/15 text-accent">
            <ScanLine className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-xl font-extrabold">Scan your food</h2>
            <p className="text-xs font-extrabold tracking-wider text-accent uppercase">Pro · coming soon</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <p className="mt-4 text-sm leading-relaxed">
        Take a photo of your plate and Atrova will estimate the calories and protein and add it to your day. This is
        planned for Atrova Pro and is not available yet.
      </p>
      <button
        type="button"
        onClick={onClose}
        className="mt-5 min-h-14 w-full rounded-2xl bg-accent text-base font-black text-accent-ink active:opacity-90"
      >
        Got it
      </button>
    </div>
  </div>
);
