import React, { useEffect, useState } from 'react';
import { Check, Lock, X } from 'lucide-react';
import { Portal } from './ui/Portal';
import { PillButton } from './ui/PillButton';
import { PAYWALL_EVENT, PRO_PREVIEW } from '../utils/paywall';
import { PRO_PERKS } from '../utils/pro';

/** Small "PRO" tag shown next to locked things. */
export const ProBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-md bg-accent px-1.5 py-0.5 text-[10px] leading-none font-extrabold tracking-wider text-accent-ink ${className}`}
  >
    <Lock className="h-2.5 w-2.5" strokeWidth={3} />
    PRO
  </span>
);

interface PaywallHostProps {
  isPro: boolean;
  onSetPro: (value: boolean) => void;
}

/** The "Go Pro" sheet. Open it from anywhere with openPaywall(). */
export const PaywallHost: React.FC<PaywallHostProps> = ({ isPro, onSetPro }) => {
  const [reason, setReason] = useState<string | null>(null);

  useEffect(() => {
    const open = (e: Event) => setReason(String((e as CustomEvent).detail ?? ''));
    window.addEventListener(PAYWALL_EVENT, open);
    return () => window.removeEventListener(PAYWALL_EVENT, open);
  }, []);

  if (reason === null || isPro) return null;
  const close = () => setReason(null);

  return (
    <Portal>
      <div
        className="anim-fade fixed inset-0 z-[60] flex items-end justify-center bg-black/75 backdrop-blur-xs"
        onClick={close}
      >
        <div
          role="dialog"
          aria-label="ATROVA Pro"
          className="anim-sheet w-full max-w-[480px] rounded-t-[20px] border-t border-line bg-surface px-5 pt-5 pb-[calc(env(safe-area-inset-bottom)+20px)]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <ProBadge />
              <h2 className="title mt-2">ATROVA Pro</h2>
              {reason && <p className="mt-1 text-sm text-muted">{reason} is part of Pro.</p>}
            </div>
            <button type="button" onClick={close} aria-label="Close" className="liquid-ctl flex h-11 w-11 items-center justify-center">
              <X className="h-5 w-5" />
            </button>
          </div>

          <ul className="mt-5 space-y-3.5">
            {PRO_PERKS.map((p) => (
              <li key={p.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink">
                  <Check className="h-3 w-3" strokeWidth={3.5} />
                </span>
                <span>
                  <span className="block text-[15px] font-bold">{p.title}</span>
                  <span className="block text-xs text-muted">{p.sub}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-6 space-y-2">
            {PRO_PREVIEW ? (
              <>
                <PillButton
                  onClick={() => {
                    onSetPro(true);
                    close();
                  }}
                >
                  Preview Pro
                </PillButton>
                <p className="text-center text-xs text-muted">Billing is not connected yet. Preview turns Pro on for this device.</p>
              </>
            ) : (
              <p className="rounded-xl bg-elevated py-3.5 text-center text-sm font-bold text-muted">Coming soon</p>
            )}
          </div>
        </div>
      </div>
    </Portal>
  );
};
