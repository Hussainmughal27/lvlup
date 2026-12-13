import React from 'react';
import { Disc, X } from 'lucide-react';
import { t } from '../../i18n';
import { WeightUnit } from '../../types/fitness';
import { toDisplayWeight } from '../../utils/planHelpers';

interface PlateCalculatorSheetProps {
  open: boolean;
  weightKg: number;
  unit: WeightUnit;
  onClose: () => void;
}

const PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25] as const;
const PLATES_LBS = [45, 35, 25, 10, 5, 2.5] as const;

const PLATE_COLORS: Record<number, string> = {
  25: 'bg-red-500/20 text-red-300 border-red-500/40',
  20: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  15: 'bg-amber-400/20 text-amber-300 border-amber-400/40',
  10: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  45: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
  35: 'bg-amber-400/20 text-amber-300 border-amber-400/40',
};

function computePlates(totalKg: number, unit: WeightUnit) {
  const total = toDisplayWeight(totalKg, unit);
  const bar = unit === 'lbs' ? 45 : 20;
  const denominations = unit === 'lbs' ? PLATES_LBS : PLATES_KG;
  if (total <= bar) {
    return { total, bar, perSide: [] as { plate: number; count: number }[], remainder: 0 };
  }

  let side = Math.round(((total - bar) / 2) * 100) / 100;
  const perSide: { plate: number; count: number }[] = [];
  for (const plate of denominations) {
    const count = Math.floor((side + 0.001) / plate);
    if (count > 0) {
      perSide.push({ plate, count });
      side = Math.round((side - count * plate) * 100) / 100;
    }
  }
  return { total, bar, perSide, remainder: side };
}

export const PlateCalculatorSheet: React.FC<PlateCalculatorSheetProps> = ({
  open,
  weightKg,
  unit,
  onClose,
}) => {
  if (!open) return null;
  const { total, bar, perSide, remainder } = computePlates(weightKg, unit);

  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="anim-sheet w-full max-w-[480px] rounded-t-[20px] border-t border-line bg-surface p-5 pb-[max(2rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Disc className="h-5 w-5 text-accent" />
            <div>
              <h2 className="text-lg font-extrabold">{t('player.plateCalcTitle')}</h2>
              <p className="font-mono text-xs text-muted">
                {total} {unit} · {t('player.plateCalcBar', { bar, unit })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('player.close')}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-line bg-bg p-4">
          {total <= bar ? (
            <p className="text-center text-sm font-semibold text-muted">
              {t('player.plateCalcBarOnly', { bar, unit })}
            </p>
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-bold tracking-wider text-muted uppercase">
                {t('player.plateCalcPerSide')}
              </p>
              <div className="flex flex-wrap gap-2">
                {perSide.map(({ plate, count }) => (
                  <span
                    key={plate}
                    className={`rounded-xl border px-3 py-1.5 font-mono text-sm font-extrabold ${
                      PLATE_COLORS[plate] ?? 'border-line bg-surface text-ink'
                    }`}
                  >
                    {count}× {plate} {unit}
                  </span>
                ))}
              </div>
              {remainder > 0 && (
                <p className="text-xs text-muted">
                  {t('player.plateCalcRemainder', { remainder, unit })}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
