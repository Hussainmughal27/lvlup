import React from 'react';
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
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="anim-sheet max-h-[85dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[20px] border-t border-line bg-surface p-5 pb-[max(2rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />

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
      </div>
    </div>
  );
};
