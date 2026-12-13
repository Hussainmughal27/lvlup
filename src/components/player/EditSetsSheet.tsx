import React, { useState } from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';
import { Stepper } from './Stepper';
import { t } from '../../i18n';
import { LoadType, SetLog, SetType, Tone, WeightUnit } from '../../types/fitness';
import { INPUT_LIMITS, pickInputRoast } from '../../utils/messages';
import { fromDisplayWeight, toDisplayWeight, weightStep } from '../../utils/planHelpers';

const SET_TYPE_CYCLE: SetType[] = ['working', 'warmup', 'drop', 'failure'];
const SET_TYPE_KEYS: Record<SetType, string> = {
  working: 'player.setTypeWorking',
  warmup: 'player.setTypeWarmup',
  drop: 'player.setTypeDrop',
  failure: 'player.setTypeFailure',
};

interface EditSetsSheetProps {
  open: boolean;
  name: string;
  loadType: LoadType;
  sets: SetLog[];
  tone: Tone;
  displayName: string;
  weightUnit: WeightUnit;
  onUpdate: (index: number, patch: Partial<SetLog>) => void;
  onClose: () => void;
}

export const EditSetsSheet: React.FC<EditSetsSheetProps> = ({
  open,
  name,
  loadType,
  sets,
  tone,
  displayName,
  weightUnit,
  onUpdate,
  onClose,
}) => {
  const [roast, setRoast] = useState<string | null>(null);
  if (!open) return null;
  const isTime = loadType === 'time';
  const showWeight =
    loadType === 'weight' || loadType === 'assist' || loadType === 'bodyweight';
  const repKind = isTime ? 'seconds' : 'reps';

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
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wider text-muted uppercase">
              {t('player.editAllSets')}
            </p>
            <h2 className="truncate text-lg font-extrabold">{name}</h2>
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

        {roast && (
          <div className="mt-3 flex items-start gap-2 rounded-2xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-xs font-bold text-danger">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{roast}</span>
          </div>
        )}

        <div className="mt-4 space-y-3">
          {sets.map((s, i) => (
            <div
              key={i}
              className={`rounded-2xl border p-3 ${
                s.done ? 'border-accent/50 bg-elevated' : 'border-line bg-bg'
              }`}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold tracking-wider text-muted uppercase">
                    {t('player.colSet')} {i + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const cur = s.setType ?? 'working';
                      const next =
                        SET_TYPE_CYCLE[(SET_TYPE_CYCLE.indexOf(cur) + 1) % SET_TYPE_CYCLE.length];
                      onUpdate(i, { setType: next });
                    }}
                    className="rounded-lg border border-line bg-surface px-2 py-0.5 text-[10px] font-bold text-accent"
                  >
                    {t(SET_TYPE_KEYS[s.setType ?? 'working'])}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdate(i, { done: !s.done })}
                  aria-label={t('player.colDone')}
                  className={`flex h-11 w-14 items-center justify-center rounded-xl border ${
                    s.done
                      ? 'border-accent bg-accent text-accent-ink'
                      : 'border-line bg-surface text-muted'
                  }`}
                >
                  <Check className="h-5 w-5 stroke-[3]" />
                </button>
              </div>
              <div className={`grid gap-2.5 ${showWeight ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {showWeight && (
                  <Stepper
                    size="md"
                    label={
                      loadType === 'assist'
                        ? t('player.assistUnitLabel', { unit: weightUnit })
                        : loadType === 'bodyweight'
                          ? t('player.addedUnitLabel', { unit: weightUnit })
                          : t('player.weightUnitLabel', { unit: weightUnit })
                    }
                    value={toDisplayWeight(s.weightKg, weightUnit)}
                    step={weightStep(weightUnit)}
                    max={weightUnit === 'lbs' ? 1100 : INPUT_LIMITS.weight.max}
                    onChange={(v) => onUpdate(i, { weightKg: fromDisplayWeight(v, weightUnit) })}
                    onAttemptedValue={(attempted) =>
                      setRoast(
                        pickInputRoast('weight', attempted, tone, displayName, weightUnit)
                      )
                    }
                  />
                )}
                <Stepper
                  size="md"
                  label={isTime ? t('player.secondsLabel') : t('player.repsLabel')}
                  value={s.reps}
                  step={isTime ? 5 : 1}
                  max={INPUT_LIMITS[repKind].max}
                  onChange={(v) => onUpdate(i, { reps: v })}
                  onAttemptedValue={(attempted) =>
                    setRoast(pickInputRoast(repKind, attempted, tone, displayName))
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
