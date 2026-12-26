import React, { useRef, useState } from 'react';
import { Check, History, NotebookPen, ChevronDown, Ellipsis, Plus, Trophy, X } from 'lucide-react';
import { ExerciseAnimation } from '../ExerciseAnimation';
import { t } from '../../i18n';
import { Exercise, ExerciseBest, ExerciseLog, LoadType, SetLog, SetType, WeightUnit } from '../../types/fitness';
import { fromDisplayWeight, isSetPR, toDisplayWeight } from '../../utils/planHelpers';
import { INPUT_LIMITS } from '../../utils/messages';
import { Sheet } from '../ui/Sheet';
import { NumField } from './NumField';

const SET_TYPES: { type: SetType; short: string; labelKey: string; hint: string }[] = [
  { type: 'working', short: '', labelKey: 'player.setTypeWorking', hint: 'A regular set' },
  { type: 'warmup', short: 'W', labelKey: 'player.setTypeWarmup', hint: 'A lighter set to get ready' },
  { type: 'drop', short: 'D', labelKey: 'player.setTypeDrop', hint: 'Reduce the weight and continue' },
  { type: 'failure', short: 'F', labelKey: 'player.setTypeFailure', hint: 'Last repetition possible with good form' },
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
  onHistory: () => void;
  onShowNote: () => void;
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
  onHistory,
  onShowNote,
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
  const cols = showWeight ? 'grid-cols-[44px_minmax(0,1.25fr)_1fr_1fr_44px]' : 'grid-cols-[44px_1fr_96px_44px]';
  const noteInput = useRef<HTMLInputElement>(null);
  const nextSet = log.sets.findIndex(set => !set.done);
  const doneCount = log.sets.filter((s) => s.done).length;

  return (
    <section id={id} className="border-b border-line">
      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={onOpenDetail}
          aria-label={`${t('player.formCues')}: ${name}`}
          className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface"
        >
          <ExerciseAnimation key={frames[0]} variant="thumb" frames={frames} alt="" />
        </button>
        <button type="button" onClick={onOpenDetail} className="min-w-0 flex-1 text-left">
          <span className="block font-display text-2xl leading-none [overflow-wrap:anywhere] font-bold">{name}</span>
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
          <Ellipsis className="h-5 w-5" />
        </button>
      </div>

      {hint && !allDone && <p className="pt-2 text-xs font-semibold text-accent">{hint}</p>}
      {(log.note || lastNote || noteOpen) && (
        <input
          ref={noteInput}
          type="text"
          maxLength={140}
          value={log.note ?? ''}
          placeholder={lastNote ? t('player.lastNote', { note: lastNote }) : t('player.notePlaceholder')}
          onChange={(e) => onNote(e.target.value)}
          className="mx-3 mt-2 min-h-10 w-[calc(100%-1.5rem)] rounded-lg border border-line bg-bg px-3 text-sm placeholder:text-muted/60 focus:border-accent focus:outline-none"
        />
      )}

      {/* Header row */}
      <div className={`mt-2 grid ${cols} items-center gap-1 text-center text-xs font-medium tracking-wide text-muted`}>
        <span>Set</span>
        <span>Last time</span>
        {showWeight && <span>{weightHead}</span>}
        <span>{isTime ? 'Sec' : 'Reps'}</span>
        <span>Done</span>
      </div>

      <div className="mt-1 space-y-1">
        {log.sets.map((s, i) => {
          const st = SET_TYPES.find((x) => x.type === (s.setType ?? 'working'));
          const prev = lastSets ? (lastSets[i] ?? lastSets[lastSets.length - 1]) : undefined;
          const pr = isSetPR(s, best, loadType);
          const typeNote = st?.short;
          return (
            <div key={i}>
              <div className={`grid ${cols} items-center gap-1 rounded-xl scroll-mt-36 scroll-mb-32 ${i === nextSet ? 'bg-accent/10 ring-1 ring-accent/30' : ''}`}>
                <button
                  type="button"
                  onClick={() => setTypeOpen(typeOpen === i ? null : i)}
                  aria-label={`Set ${i + 1}, ${t(st?.labelKey ?? 'player.setTypeWorking')}. Change type`}
                  aria-expanded={typeOpen === i}
                  className={`relative mx-auto flex h-11 w-11 items-center justify-center rounded-lg font-mono text-[15px] font-black ${
                    typeNote || s.done ? 'text-accent' : 'text-ink'
                  }`}
                >
                  {typeNote || i + 1}
                  <ChevronDown size={12} aria-hidden />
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
                  className="flex h-11 w-11 items-center justify-center"
                >
                  <span className={`flex h-9 w-9 items-center justify-center rounded-[10px] border ${s.done ? 'border-transparent bg-accent/15 text-accent' : i === nextSet ? 'border-transparent bg-signal text-signal-ink' : 'border-line bg-surface text-muted'}`}>
                    <Check className={s.done ? 'anim-pop h-5 w-5' : 'h-5 w-5'} strokeWidth={2.5} />
                  </span>
                </button>
              </div>
              {typeOpen === i && (
                <Sheet label={`Set ${i + 1} type`} onClose={() => setTypeOpen(null)}>
                  <div className="mb-2 flex items-center justify-between">
                    <h2 className="heading">Set {i + 1} type</h2>
                    <button type="button" aria-label="Close" className="grid h-11 w-11 place-items-center" onClick={() => setTypeOpen(null)}>
                      <X size={20} />
                    </button>
                  </div>
                  {SET_TYPES.map((x) => (
                    <button
                      key={x.type}
                      type="button"
                      onClick={() => {
                        onChangeSet(i, { setType: x.type });
                        setTypeOpen(null);
                      }}
                      aria-pressed={(s.setType ?? 'working') === x.type}
                      className={`flex min-h-16 w-full items-center gap-3 rounded-xl border px-3 text-left text-sm font-semibold ${
                        (s.setType ?? 'working') === x.type ? 'border-accent bg-accent/15 text-accent' : 'border-transparent text-ink'
                      }`}
                    >
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-bg">{x.short || i + 1}</span>
                      <span className="flex-1">
                        <span className="block">{t(x.labelKey)}</span>
                        <span className="text-xs font-medium text-muted">{x.hint}</span>
                      </span>
                      {(s.setType ?? 'working') === x.type && <Check size={18} />}
                    </button>
                  ))}
                </Sheet>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-2 grid grid-cols-3 border-t border-line">
        <button
          type="button"
          onClick={onAddSet}
          className="flex min-h-11 w-full items-center gap-1.5 text-sm font-semibold text-ink active:opacity-70"
        >
          <Plus className="h-4 w-4" strokeWidth={2.6} /> Add set
        </button>
        <button type="button" className="flex min-h-11 items-center justify-center gap-1.5 text-sm font-semibold" onClick={() => {
          onShowNote();
          requestAnimationFrame(() => noteInput.current?.focus());
        }}>
          <NotebookPen size={16} /> Notes
        </button>
        <button type="button" className="flex min-h-11 items-center justify-end gap-1.5 text-sm font-semibold" onClick={onHistory}>
          <History size={16} /> History
        </button>
      </div>

      {allDone && doneMessage && <p className="anim-pop px-3 pt-2.5 text-center text-xs font-bold text-accent">{doneMessage}</p>}
    </section>
  );
};
