import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Film,
  Check,
  Copy,
  Disc,
  History,
  Info,
  Trophy,
} from 'lucide-react';
import { setLine } from './setLine';
import { ExerciseAnimation } from '../ExerciseAnimation';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { PlateCalculatorSheet } from './PlateCalculatorSheet';
import { PlayerFooter } from './PlayerFooter';
import { Stepper } from './Stepper';
import { t } from '../../i18n';
import {
  Exercise,
  ExerciseBest,
  ExerciseLog,
  SetType,
  Tone,
  WeightUnit,
} from '../../types/fitness';
import { INPUT_LIMITS, pickInputRoast, pickZeroRoast } from '../../utils/messages';
import {
  fromDisplayWeight,
  getExerciseLoadType,
  isSetPR,
  toDisplayWeight,
  weightStep,
} from '../../utils/planHelpers';

const SET_TYPES: { type: SetType; short: string; labelKey: string }[] = [
  { type: 'working', short: '', labelKey: 'player.setTypeWorking' },
  { type: 'warmup', short: 'W', labelKey: 'player.setTypeWarmup' },
  { type: 'drop', short: 'D', labelKey: 'player.setTypeDrop' },
  { type: 'failure', short: 'F', labelKey: 'player.setTypeFailure' },
];

interface SetViewProps {
  name: string;
  exercise?: Exercise;
  log: ExerciseLog;
  activeSet: number;
  lastSummary: string | null;
  lastNote: string | null;
  best: ExerciseBest | null;
  tone: Tone;
  displayName: string;
  weightUnit: WeightUnit;
  onWeight: (kg: number) => void;
  onReps: (reps: number) => void;
  onSetType: (type: SetType) => void;
  onNote: (note: string) => void;
  onCopyPrevSet: () => void;
  onDone: () => void;
  onSelectSet: (index: number) => void;
  onOpenDetail: () => void;
  onOpenHistory: () => void;
  onSwap: () => void;
  onEditAll: () => void;
  clipCount: number;
  onViewClips: () => void;
  /** Rest after each set, in seconds. */
  restSeconds: number;
}

export const SetView: React.FC<SetViewProps> = ({
  name,
  exercise,
  log,
  activeSet,
  lastSummary,
  lastNote,
  best,
  tone,
  displayName,
  weightUnit,
  onWeight,
  onReps,
  onSetType,
  onNote,
  onCopyPrevSet,
  onDone,
  onSelectSet,
  onOpenDetail,
  onOpenHistory,
  onSwap,
  onEditAll,
  clipCount,
  onViewClips,
  restSeconds,
}) => {
  const [roast, setRoast] = useState<string | null>(null);
  const [showPlates, setShowPlates] = useState(false);
  const [notesOpen, setNotesOpen] = useState(() => !!log.note);
  const loadType = log.loadType ?? getExerciseLoadType(exercise);
  const isTime = loadType === 'time';
  const showWeight =
    loadType === 'weight' || loadType === 'assist' || loadType === 'bodyweight';
  const showPlateCalc = loadType === 'weight' && exercise?.equipment === 'barbell';
  const set = log.sets[activeSet];
  const activeType: SetType = set.setType ?? 'working';
  const setIsPR = isSetPR({ ...set, done: true }, best, loadType);
  const prevSet = activeSet > 0 ? log.sets[activeSet - 1] : null;
  const canCopyPrev =
    !!prevSet &&
    !set.done &&
    (prevSet.weightKg !== set.weightKg || prevSet.reps !== set.reps);
  const frames = exercise?.media?.frames ?? [];
  const repKind = isTime ? 'seconds' : 'reps';
  const muscleText = exercise?.muscle.replace(/_/g, ' ');
  const doneSets = log.sets.map((x, i) => ({ x, i })).filter(({ x }) => x.done);
  const restText = restSeconds >= 60 ? `${Math.floor(restSeconds / 60)}:${String(restSeconds % 60).padStart(2, '0')}` : `${restSeconds}s`;

  const handleDone = () => {
    if (set.reps <= 0) {
      setRoast(pickZeroRoast(repKind, tone, displayName));
      return;
    }
    if (loadType === 'weight' && set.weightKg <= 0) {
      setRoast(pickZeroRoast('weight', tone, displayName));
      return;
    }
    navigator.vibrate?.(18);
    onDone();
  };

  const ActionButton: React.FC<{
    label: string;
    onClick: () => void;
    active?: boolean;
    children: React.ReactNode;
  }> = ({ label, onClick, active, children }) => (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl border text-[11px] font-bold ${
        active ? 'border-accent bg-accent/10 text-accent' : 'border-line bg-bg text-ink active:bg-elevated'
      }`}
    >
      <span className="text-accent">{children}</span>
      {label}
    </button>
  );

  return (
    <>
      <div className="anim-page space-y-4 px-4 pt-4 pb-40">
        {/* Set dots */}
        <div className="flex items-center justify-center gap-2" role="tablist">
          {log.sets.map((s, i) => {
            const st = SET_TYPES.find((x) => x.type === (s.setType ?? 'working'));
            const pr = isSetPR(s, best, loadType);
            return (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === activeSet}
                aria-label={t('player.setOf', { current: i + 1, total: log.sets.length })}
                onClick={() => onSelectSet(i)}
                className={`relative flex h-10 w-10 items-center justify-center rounded-full text-xs font-extrabold ${
                  s.done
                    ? 'bg-accent text-accent-ink'
                    : i === activeSet
                      ? 'text-accent ring-2 ring-accent'
                      : 'bg-elevated text-muted'
                }`}
              >
                {s.done ? <Check className="h-4 w-4 stroke-[3]" /> : st?.short || i + 1}
                {pr && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-black text-black">
                    ★
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Exercise hero */}
        <Card className="space-y-3.5">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {muscleText && (
                  <span className="section-label">{muscleText}</span>
                )}
                {setIsPR && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/20 px-2 py-0.5 text-[10px] font-black tracking-wider text-amber-300 uppercase">
                    <Trophy className="h-3 w-3" />
                    {t('player.prBadge')}
                  </span>
                )}
              </div>
              <h1 className="title mt-1">{name}</h1>
              <p className="mt-1.5 font-mono text-xs font-semibold text-muted">
                {t('player.setOf', { current: activeSet + 1, total: log.sets.length })} ·{' '}
                {t('player.target', { reps: log.targetReps })} · Rest {restText}
              </p>
            </div>
            {frames.length > 0 && (
              <button
                type="button"
                onClick={onOpenDetail}
                aria-label={t('player.formCues')}
                className="h-[72px] w-[72px] shrink-0 rounded-xl border border-line"
              >
                <ExerciseAnimation variant="thumb" frames={frames} alt={name} />
              </button>
            )}
          </div>

          <div className="rounded-xl bg-bg px-3 py-2.5">
            <p className="text-sm font-semibold text-ink">
              {lastSummary ? t('player.lastTime', { summary: lastSummary }) : t('player.firstTime')}
            </p>
            {lastNote && (
              <p className="mt-0.5 text-xs text-muted">{t('player.lastNote', { note: lastNote })}</p>
            )}
          </div>

          <div className="grid grid-cols-4 gap-2">
            <ActionButton label="Form" onClick={onOpenDetail}>
              <Info className="h-5 w-5" />
            </ActionButton>
            <ActionButton label="History" onClick={onOpenHistory}>
              <History className="h-5 w-5" />
            </ActionButton>
            <ActionButton label="Swap" onClick={onSwap}>
              <ArrowLeftRight className="h-5 w-5" />
            </ActionButton>
            <ActionButton label="Notes" onClick={() => setNotesOpen((v) => !v)} active={notesOpen || !!log.note}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 4h14v16H5z" />
                <path d="M9 9h6M9 13h6M9 17h3" />
              </svg>
            </ActionButton>
          </div>

          {notesOpen && (
            <input
              type="text"
              maxLength={140}
              value={log.note ?? ''}
              placeholder={t('player.notePlaceholder')}
              onChange={(e) => onNote(e.target.value)}
              className="min-h-11 w-full rounded-2xl border border-line bg-bg px-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
            />
          )}
        </Card>

        {/* Logging */}
        <Card className="space-y-4">
          <div className="grid grid-cols-4 gap-1.5">
            {SET_TYPES.map((st) => {
              const selected = activeType === st.type;
              return (
                <button
                  key={st.type}
                  type="button"
                  onClick={() => onSetType(st.type)}
                  className={`min-h-9 rounded-xl border text-[11px] font-extrabold ${
                    selected
                      ? 'border-accent bg-accent/15 text-accent'
                      : 'border-line bg-bg text-muted active:bg-elevated'
                  }`}
                >
                  {t(st.labelKey)}
                </button>
              );
            })}
          </div>

          {showWeight && (
            <Stepper
              size="xl"
              label={
                loadType === 'assist'
                  ? t('player.assistUnitLabel', { unit: weightUnit })
                  : loadType === 'bodyweight'
                    ? t('player.addedUnitLabel', { unit: weightUnit })
                    : t('player.weightUnitLabel', { unit: weightUnit })
              }
              value={toDisplayWeight(set.weightKg, weightUnit)}
              step={weightStep(weightUnit)}
              max={weightUnit === 'lbs' ? 1100 : INPUT_LIMITS.weight.max}
              unit={weightUnit}
              onChange={(v) => onWeight(fromDisplayWeight(v, weightUnit))}
              onAttemptedValue={(attempted) =>
                setRoast(pickInputRoast('weight', attempted, tone, displayName, weightUnit))
              }
            />
          )}
          <Stepper
            size="xl"
            label={isTime ? t('player.secondsLabel') : t('player.repsLabel')}
            value={set.reps}
            step={isTime ? 5 : 1}
            max={INPUT_LIMITS[repKind].max}
            onChange={onReps}
            onAttemptedValue={(attempted) =>
              setRoast(
                attempted <= 0
                  ? pickZeroRoast(repKind, tone, displayName)
                  : pickInputRoast(repKind, attempted, tone, displayName)
              )
            }
          />

          {roast && (
            <div className="flex items-start gap-2 rounded-2xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-xs font-bold text-danger">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{roast}</span>
            </div>
          )}

          {(showPlateCalc || (canCopyPrev && prevSet)) && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {showPlateCalc && (
                <button
                  type="button"
                  onClick={() => setShowPlates(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-bg px-2.5 py-1.5 text-xs font-bold text-ink active:bg-elevated"
                >
                  <Disc className="h-3.5 w-3.5 text-accent" />
                  {t('player.plateCalcBtn')}
                </button>
              )}
              {canCopyPrev && prevSet && (
                <button
                  type="button"
                  onClick={onCopyPrevSet}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-bg px-2.5 py-1.5 text-xs font-bold text-accent active:bg-elevated"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {t('player.copyPrevSet', { set: activeSet })}
                </button>
              )}
            </div>
          )}
        </Card>

        {/* Sets done so far on this exercise */}
        {doneSets.length > 0 && (
          <ul className="divide-y divide-line px-1">
            {doneSets.map(({ x, i }) => (
              <li key={i} className="anim-rise flex items-center justify-between gap-3 py-2 text-sm">
                <span className="flex items-center gap-2 font-bold text-muted">
                  <Check className="h-4 w-4 stroke-[3] text-accent" />
                  Set {i + 1}
                </span>
                <span className="font-mono font-black">{setLine(loadType, x, weightUnit)}</span>
              </li>
            ))}
          </ul>
        )}

        {clipCount > 0 && (
          <button
            type="button"
            onClick={onViewClips}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-accent/40 bg-accent/10 text-sm font-bold text-accent"
          >
            <Film className="h-4 w-4" />
            {clipCount} {clipCount === 1 ? 'clip' : 'clips'} saved for this exercise. View
          </button>
        )}

        <Button variant="ghost" full onClick={onEditAll}>
          {t('player.editAllSets')}
        </Button>
      </div>

      <PlayerFooter>
        <Button size="lg" full onClick={handleDone}>
          <Check className="h-5 w-5 stroke-[3]" />
          {set.done ? t('player.saveSet') : t('player.doneSet')}
        </Button>
      </PlayerFooter>

      <PlateCalculatorSheet
        open={showPlates}
        weightKg={set.weightKg}
        unit={weightUnit}
        onClose={() => setShowPlates(false)}
      />
    </>
  );
};
