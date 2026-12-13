import React from 'react';
import { Check, X } from 'lucide-react';
import { t } from '../i18n';
import { Portal } from './ui/Portal';
import { EquipmentType } from '../types/fitness';
import { EXERCISES } from '../utils/planHelpers';
import { ALL_EQUIPMENT, GYM_PRESETS } from '../utils/gym';

interface MyGymSheetProps {
  open: boolean;
  /** Exercise ids the gym does NOT have. */
  unavailable: string[];
  onChange: (unavailable: string[]) => void;
  onClose: () => void;
}

const GROUPS = ALL_EQUIPMENT;
const PRESETS = GYM_PRESETS;

export const MyGymSheet: React.FC<MyGymSheetProps> = ({
  open,
  unavailable,
  onChange,
  onClose,
}) => {
  if (!open) return null;
  const off = new Set(unavailable);

  const toggle = (id: string) => {
    const next = new Set(off);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(Array.from(next));
  };
  const applyPreset = (has: EquipmentType[]) => {
    onChange(EXERCISES.filter((e) => !has.includes(e.equipment)).map((e) => e.id));
  };
  const setGroup = (ids: string[], available: boolean) => {
    const next = new Set(off);
    for (const id of ids) {
      if (available) next.delete(id);
      else next.add(id);
    }
    onChange(Array.from(next));
  };

  return (
    <Portal>
<div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="anim-sheet flex max-h-[88dvh] w-full max-w-[480px] flex-col rounded-t-[20px] border-t border-line bg-surface p-5 pb-[max(2rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold">My gym</h2>
            <p className="mt-1 text-xs leading-snug text-muted">
              Pick a setup, then switch off anything your gym does not have. Those exercises are
              left out of routines, plans and swap suggestions.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('player.close')}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => applyPreset(p.has)}
              className="flex min-h-16 flex-col items-center justify-center rounded-2xl border border-line bg-bg px-2 text-center active:bg-elevated"
            >
              <span className="text-xs font-extrabold">{p.label}</span>
              <span className="mt-0.5 text-[10px] leading-tight text-muted">{p.hint}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-5 overflow-y-auto pr-1">
          {GROUPS.map((group) => {
            const items = EXERCISES.filter((e) => e.equipment === group);
            if (items.length === 0) return null;
            const ids = items.map((e) => e.id);
            const allOn = ids.every((id) => !off.has(id));
            return (
              <section key={group} className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold tracking-wider text-muted uppercase">
                    {t(`equipment.${group}`)} ({items.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setGroup(ids, !allOn)}
                    className="min-h-9 rounded-xl px-2 text-xs font-bold text-accent"
                  >
                    {allOn ? 'Turn all off' : 'Turn all on'}
                  </button>
                </div>
                <div className="space-y-1.5">
                  {items.map((ex) => {
                    const on = !off.has(ex.id);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        role="switch"
                        aria-checked={on}
                        onClick={() => toggle(ex.id)}
                        className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border px-3.5 text-left ${
                          on ? 'border-line bg-bg' : 'border-line bg-bg opacity-50'
                        }`}
                      >
                        <span className="min-w-0 truncate text-sm font-bold">{ex.name}</span>
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                            on ? 'bg-accent text-accent-ink' : 'border border-line text-transparent'
                          }`}
                        >
                          <Check className="h-4 w-4 stroke-[3]" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
    </Portal>
  );
};
