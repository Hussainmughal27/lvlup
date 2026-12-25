import React from 'react';
import { Sheet } from './ui/Sheet';
import { ChevronRight, X } from 'lucide-react';
import { t } from '../i18n';
import {
  countPlannedSets,
  estimateSessionMinutes,
  getSessionKeys,
  getSessionPlan,
  sessionLabel,
} from '../utils/planHelpers';

interface WorkoutPickerSheetProps {
  open: boolean;
  restSeconds: number;
  week: number;
  onClose: () => void;
  onPick: (sessionKey: string) => void;
}

export const WorkoutPickerSheet: React.FC<WorkoutPickerSheetProps> = ({
  open,
  restSeconds,
  week,
  onClose,
  onPick,
}) => {
  if (!open) return null;

  return (
    <Sheet label={t('home.pickerTitle')} onClose={onClose}>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold">{t('home.pickerTitle')}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('home.close')}
          className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-bg text-ink"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <ul className="mt-4 space-y-2.5">
        {getSessionKeys().map((key) => (
          <li key={key}>
            <button
              type="button"
              onClick={() => onPick(key)}
              className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border border-line bg-bg px-4 py-3 text-left active:bg-elevated"
            >
              <div>
                <p className="text-[15px] font-bold">{sessionLabel(key)}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {t('home.pickerMeta', {
                    exercises: getSessionPlan(key, week).length,
                    sets: countPlannedSets(key, week),
                    minutes: estimateSessionMinutes(key, restSeconds, week),
                  })}
                </p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
};
