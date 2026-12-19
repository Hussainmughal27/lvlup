import React, { useState } from 'react';
import { Check, EllipsisVertical, Plus, Trophy } from 'lucide-react';
import { ExerciseAnimation } from '../ExerciseAnimation';
import { t } from '../../i18n';
import { Exercise, ExerciseBest, ExerciseLog, LoadType, SetLog, SetType, WeightUnit } from '../../types/fitness';
import { fromDisplayWeight, isSetPR, toDisplayWeight } from '../../utils/planHelpers';
import { INPUT_LIMITS } from '../../utils/messages';
import { NumField } from './NumField';

const SET_TYPES: { type: SetType; short: string; labelKey: string }[] = [
  { type: 'working', short: '', labelKey: 'player.setTypeWorking' },
  { type: 'warmup', short: 'W', labelKey: 'player.setTypeWarmup' },
  { type: 'drop', short: 'D', labelKey: 'player.setTypeDrop' },
  { type: 'failure', short: 'F', labelKey: 'player.setTypeFailure' },
];

const restText = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s}s`);

/** What the same set looked like last time, short: "60×8", "12", "40s". */
function previousText(loadType: LoadType, s: SetLog | undefined, unit: WeightUnit): string {
  if (!s) return '–';
  if (loadType === 'time') return `${s.reps}s`;
  if (loadType === 'bodyweight' && s.weightKg === 0) return String(s.reps);
  return `${toDisplayWeight(s.weightKg, unit)}×${s.reps}`;
}

export interface ExerciseBlockProps {
  id: string;
  log: ExerciseLog;
  meta?: Exercise;
  name: string;
  loadType: LoadType;
  weightUnit: WeightUnit;
  lastSets: SetLog[] | null;
  lastNote: string | null;
  best: ExerciseBest | null;
  hint: string | null;
  restSeconds: number;
  doneMessage: string | null;
  noteOpen: boolean;
  onOpenDetail: () => void;
  onOpenMenu: () => void;
  onChangeSet: (setIndex: number, patch: Partial<SetLog>) => void;
  onToggleDone: (setIndex: number) => void;
  onAddSet: () => void;
  onNote: (note: string) => void;
  onTooBig: (kind: 'weight' | 'reps' | 'seconds', attempted: number) => void;
}

export const ExerciseBlock: React.FC<ExerciseBlockProps> = ({
  id,
  log,
  meta,
  name,
  loadType,
  weightUnit,
  lastSets,
  lastNote,
  best,
  hint,
  restSeconds,
  doneMessage,
  noteOpen,
  onOpenDetail,
  onOpenMenu,
  onChangeSet,
  onToggleDone,
  onAddSet,
  onNote,
  onTooBig,
}) => {
  const [typeOpen, setTypeOpen] = useState<number | null>(null);
  const isTime = loadType === 'time';
  const showWeight = !isTime;
  const frames = meta?.media?.frames ?? [];
  const allDone = log.sets.length > 0 && log.sets.every((s) => s.done);
  const weightHead = loadType === 'assist' ? 'ASSIST' : loadType === 'bodyweight' ? `+${weightUnit.toUpperCase()}` : weightUnit.toUpperCase();
  const cols = showWeight ? 'grid-cols-[40px_1fr_68px_68px_44px]' : 'grid-cols-[40px_1fr_96px_44px]';
  const doneCount = log.sets.filter((s) => s.done).length;

  return (
    <section id={id} className="soft-glass scroll-mt-28 rounded-2xl border pb-3">
      <div className="flex items-center gap-3 px-3 pt-3">
        <button
          type="button"
          onClick={onOpenDetail}
          aria-label={`${t('player.formCues')}: ${name}`}
          className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-line"
        >
          {frames.length > 0 ? <ExerciseAnimation variant="thumb" frames={frames} alt="" /> : <span className="block h-full w-full bg-elevated" />}
        </button>
        <button type="button" onClick={onOpenDetail} className="min-w-0 flex-1 text-left">
          <span className="block truncate text-[16px] leading-tight font-extrabold text-accent">{name}</span>
          <span className="mt-0.5 block truncate text-xs text-muted">
            {doneCount}/{log.sets.length} sets · Rest {restText(restSeconds)}
          </span>
        </button>
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={`More for ${name}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted active:bg-elevated"
        >
          <EllipsisVertical className="h-5 w-5" />
        </button>
      </div>

      {hint && !allDone && <p className="px-3 pt-2 text-xs font-semibold text-accent">{hint}</p>}
      {(log.note || lastNote || noteOpen) && (
        <input
          type="text"
          maxLength={140}
          value={log.note ?? ''}
          placeholder={lastNote ? t('player.lastNote', { note: lastNote }) : t('player.notePlaceholder')}
          onChange={(e) => onNote(e.target.value)}
          className="mx-3 mt-2 min-h-10 w-[calc(100%-1.5rem)] rounded-lg border border-line bg-bg px-3 text-sm placeholder:text-muted/60 focus:border-accent focus:outline-none"
        />
      )}

      {/* Header row */}
      <div className={`mt-3 grid ${cols} items-center gap-2 px-3 text-center text-[11px] font-bold tracking-wider text-muted`}>
        <span>SET</span>
        <span>PREVIOUS</span>
        {showWeight && <span>{weightHead}</span>}
        <span>{isTime ? 'SEC' : 'REPS'}</span>
        <span aria-hidden="true" />
      </div>

      <div className="mt-1.5 space-y-1.5">
        {log.sets.map((s, i) => {
          const st = SET_TYPES.find((x) => x.type === (s.setType ?? 'working'));
          const prev = lastSets ? (lastSets[i] ?? lastSets[lastSets.length - 1]) : undefined;
          const pr = isSetPR(s, best, loadType);
          const typeNote = st?.short;
          return (
            <div key={i}>
              <div className={`grid ${cols} items-center gap-2 px-3 py-1 transition-colors ${s.done ? 'bg-accent/12' : ''}`}>
                <button
                  type="button"
                  onClick={() => setTypeOpen(typeOpen === i ? null : i)}
                  aria-label={`Set ${i + 1}, ${t(st?.labelKey ?? 'player.setTypeWorking')}. Change type`}
                  aria-expanded={typeOpen === i}
                  className={`relative mx-auto flex h-10 w-10 items-center justify-center rounded-lg font-mono text-[15px] font-black ${
                    typeNote === 'W' ? 'text-amber-300' : typeNote === 'D' ? 'text-sky-300' : typeNote === 'F' ? 'text-danger' : 'text-ink'
                  } ${typeOpen === i ? 'bg-elevated' : ''}`}
                >
                  {typeNote || i + 1}
                  {pr && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-black" aria-label="Personal record">
                      <Trophy className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  disabled={!prev || s.done}
                  onClick={() => prev && onChangeSet(i, { weightKg: prev.weightKg, reps: prev.reps })}
                  aria-label={prev ? `Use previous: ${previousText(loadType, prev, weightUnit)}` : 'No previous set'}
                  className="min-h-11 truncate rounded-lg text-center font-mono text-[13px] font-semibold text-muted enabled:active:bg-elevated"
                >
                  {previousText(loadType, prev, weightUnit)}
                </button>
                {showWeight && (
                  <NumField
                    decimal
                    label={`Set ${i + 1} ${weightHead}`}
                    value={toDisplayWeight(s.weightKg, weightUnit)}
                    max={weightUnit === 'lbs' ? 1100 : INPUT_LIMITS.weight.max}
                    done={s.done}
                    placeholder={loadType === 'bodyweight' ? '0' : '–'}
                    onChange={(v) => onChangeSet(i, { weightKg: fromDisplayWeight(v, weightUnit) })}
                    onTooBig={(n) => onTooBig('weight', n)}
                  />
                )}
                <NumField
                  label={`Set ${i + 1} ${isTime ? 'seconds' : 'reps'}`}
                  value={s.reps}
                  max={INPUT_LIMITS[isTime ? 'seconds' : 'reps'].max}
                  done={s.done}
                  onChange={(v) => onChangeSet(i, { reps: v })}
                  onTooBig={(n) => onTooBig(isTime ? 'seconds' : 'reps', n)}
                />
                <button
                  type="button"
                  onClick={() => onToggleDone(i)}
                  aria-label={s.done ? `Set ${i + 1} done. Tap to undo` : `Mark set ${i + 1} done`}
                  aria-pressed={s.done}
                  className={`mx-auto flex h-11 w-11 items-center justify-center rounded-lg border transition-all active:scale-90 ${
                    s.done ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-elevated text-muted'
                  }`}
                >
                  <Check className="h-5 w-5" strokeWidth={3} />
                </button>
              </div>
              {typeOpen === i && (
                <div className="anim-fade mx-3 mt-1 grid grid-cols-4 gap-1.5">
                  {SET_TYPES.map((x) => (
                    <button
                      key={x.type}
                      type="button"
                      onClick={() => {
                        onChangeSet(i, { setType: x.type });
                        setTypeOpen(null);
                      }}
                      className={`min-h-10 rounded-lg border text-[11px] font-extrabold ${
                        (s.setType ?? 'working') === x.type ? 'border-accent bg-accent/15 text-accent' : 'border-line bg-bg text-muted'
                      }`}
                    >
                      {t(x.labelKey)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="px-3 pt-2">
        <button
          type="button"
          onClick={onAddSet}
          className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-elevated text-sm font-bold text-ink active:opacity-70"
        >
          <Plus className="h-4 w-4" strokeWidth={2.6} /> Add set
        </button>
      </div>

      {allDone && doneMessage && <p className="anim-pop px-3 pt-2.5 text-center text-xs font-bold text-accent">{doneMessage}</p>}
    </section>
  );
};
