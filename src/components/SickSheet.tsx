import React from 'react';
import { HeartPulse, X } from 'lucide-react';
import { Button } from './ui/Button';
import { t } from '../i18n';

interface SickSheetProps {
  open: boolean;
  /** how many sick days in a row including today */
  daysInRow: number;
  onConfirm: () => void;
  onClose: () => void;
}

export const SickSheet: React.FC<SickSheetProps> = ({ open, daysInRow, onConfirm, onClose }) => {
  if (!open) return null;
  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="anim-sheet max-h-[88dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[20px] border-t border-line bg-surface p-5 pb-[max(2rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent/15 text-accent">
              <HeartPulse className="h-6 w-6" />
            </span>
            <h2 className="text-xl font-extrabold">{t('sick.title')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('sick.cancel')}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed">{t('sick.body')}</p>
        <ul className="mt-3 space-y-1.5 text-sm text-muted">
          <li>• {t('sick.tipWater')}</li>
          <li>• {t('sick.tipWalk')}</li>
        </ul>
        <p className="mt-4 rounded-2xl border border-line bg-bg p-3.5 text-xs leading-relaxed text-muted">
          {t('sick.safety')}
        </p>
        {daysInRow >= 3 && (
          <p className="mt-3 text-xs font-bold text-accent">{t('sick.longNote')}</p>
        )}

        <div className="mt-5 space-y-2.5">
          <Button size="lg" full onClick={onConfirm}>
            {t('sick.confirm')}
          </Button>
          <Button variant="ghost" full onClick={onClose}>
            {t('sick.cancel')}
          </Button>
        </div>
      </div>
    </div>
  );
};
