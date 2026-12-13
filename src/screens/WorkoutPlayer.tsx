import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ListChecks } from 'lucide-react';
import { SoundToggle } from '../components/SoundToggle';
import { EditSetsSheet } from '../components/player/EditSetsSheet';
import { ExerciseComplete } from '../components/player/ExerciseComplete';
import { ExerciseHistorySheet } from '../components/player/ExerciseHistorySheet';
import { CameraSheet, CapturedMedia } from '../components/creator/CameraSheet';
import { sessionName } from '../utils/sessionName';
import { ClipsSheet } from '../components/creator/ClipsSheet';
import { ExercisePickerModal } from '../components/player/ExercisePickerModal';
import { ExerciseSetup } from '../components/player/ExerciseSetup';
import { OverviewSheet } from '../components/player/OverviewSheet';
import { RestView } from '../components/player/RestView';
import { SetView } from '../components/player/SetView';
import { Button } from '../components/ui/Button';
import { t } from '../i18n';
import { generateId, storage } from '../storage';
import {
  Exercise,
  ExerciseBest,
  ExerciseHistoryEntry,
  ExerciseLog,
  MediaAsset,
  LoadType,
  SetLog,
  SetType,
  Tone,
  WeightUnit,
  WorkoutSession,
} from '../types/fitness';
import { pickMessage } from '../utils/messages';
import {
  formatWeight,
  getExerciseById,
  getExerciseLoadType,
  getWeightIncrementKg,
  parseRepTarget,
} from '../utils/planHelpers';
import { unlockAudio } from '../utils/sound';

interface WorkoutPlayerProps {
  initialSession: WorkoutSession;
  restSeconds: number;
  tone: Tone;
  displayName: string;
  weightUnit: WeightUnit;
  unavailableExercises: string[];
  onOpenExerciseDetail: (exercise: Exercise) => void;
  onCompleteSession: (completedSession: WorkoutSession) => void;
  onExitToToday: () => void;
  onStorageError: () => void;
}

type View = 'setup' | 'set' | 'rest' | 'complete';
interface Position {
  idx: number;
  view: View;
  activeSet: number;
}

function deriveView(log: ExerciseLog): { view: View; activeSet: number } {
  const done = log.sets.filter((s) => s.done).length;
  const firstUndone = log.sets.findIndex((s) => !s.done);
  if (done === 0) return { view: 'setup', activeSet: 0 };
  if (firstUndone === -1) return { view: 'complete', activeSet: log.sets.length - 1 };
  return { view: 'set', activeSet: firstUndone };
}

function initialPosition(session: WorkoutSession): Position {
  const found = session.exercises.findIndex((ex) => ex.sets.some((s) => !s.done));
  const idx = found >= 0 ? found : 0;
  return { idx, ...deriveView(session.exercises[idx]) };
}

function setText(loadType: LoadType, s: SetLog, unit: WeightUnit): string {
  if (loadType === 'time') return `${s.reps}s`;
  if (loadType === 'bodyweight') return `${s.reps} reps`;
  return `${formatWeight(s.weightKg, unit)} × ${s.reps}`;
}

export const WorkoutPlayer: React.FC<WorkoutPlayerProps> = ({
  initialSession,
  restSeconds,
  tone,
  displayName,
  weightUnit,
  onOpenExerciseDetail,
  onCompleteSession,
  unavailableExercises,
  onExitToToday,
  onStorageError,
}) => {
  const [session, setSession] = useState<WorkoutSession>(initialSession);
  const [clips, setClips] = useState<MediaAsset[]>([]);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [clipsOpen, setClipsOpen] = useState(false);

  // Clips already recorded in this workout (e.g. before a page reload).
  useEffect(() => {
    let cancelled = false;
    storage
      .listMedia(initialSession.id)
      .then((list) => {
        if (!cancelled) setClips(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initialSession.id]);
  const [pos, setPos] = useState<Position>(() => initialPosition(initialSession));
  const [rest, setRest] = useState<{ endAt: number; totalMs: number } | null>(null);
  const [lastPerfMap, setLastPerfMap] = useState<Record<string, SetLog[] | null>>({});
  const [lastNoteMap, setLastNoteMap] = useState<Record<string, string | null>>({});
  const [bestMap, setBestMap] = useState<Record<string, ExerciseBest | null>>({});
  const [showExit, setShowExit] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showOverview, setShowOverview] = useState(false);
  const [pickerMode, setPickerMode] = useState<'swap' | 'add' | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [historyEntries, setHistoryEntries] = useState<ExerciseHistoryEntry[]>([]);
  const [playerMessage, setPlayerMessage] = useState<string | null>(() => {
    const p = initialPosition(initialSession);
    if (p.view !== 'complete') return null;
    const ex = initialSession.exercises[p.idx];
    const exName = ex.name ?? getExerciseById(ex.exerciseId)?.name ?? ex.exerciseId;
    return pickMessage('exerciseDone', tone, { name: displayName, exercise: exName });
  });

  const saveTimeoutRef = useRef<number | null>(null);
  const latestSessionRef = useRef<WorkoutSession>(initialSession);
  // true once the player is closed on purpose (finish / discard / save & exit)
  const closedRef = useRef(false);

  /* ---------- load "last time" for every exercise ---------- */
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const entries = await Promise.all(
          initialSession.exercises.map(async (ex) => {
            const [perf, best, note] = await Promise.all([
              storage.getLastPerformance(ex.exerciseId),
              storage.getExerciseBest(ex.exerciseId),
              storage.getLastNote(ex.exerciseId),
            ]);
            return { id: ex.exerciseId, perf, best, note };
          })
        );
        if (active) {
          setLastPerfMap(Object.fromEntries(entries.map((e) => [e.id, e.perf])));
          setBestMap(Object.fromEntries(entries.map((e) => [e.id, e.best])));
          setLastNoteMap(Object.fromEntries(entries.map((e) => [e.id, e.note])));
        }
      } catch {
        onStorageError();
      }
    })();
    return () => {
      active = false;
    };
  }, [initialSession.exercises, onStorageError]);

  /* ---------- keep the screen awake ---------- */
  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null;
    let released = false;
    const requestLock = async () => {
      try {
        if ('wakeLock' in navigator && !released) {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch {
        // unsupported or battery-restricted: ignore
      }
    };
    void requestLock();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void requestLock();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      released = true;
      document.removeEventListener('visibilitychange', onVisible);
      void wakeLock?.release().catch(() => { });
    };
  }, []);

  /* ---------- autosave (debounced) ---------- */
  const scheduleAutosave = useCallback(
    (next: WorkoutSession) => {
      if (saveTimeoutRef.current) window.clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = window.setTimeout(() => {
        saveTimeoutRef.current = null;
        storage.saveSession(next).catch(() => onStorageError());
      }, 300);
    },
    [onStorageError]
  );

  // If the player is torn down mid-debounce (phone back button), write the
  // latest state instead of losing the last change.
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        window.clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
        if (!closedRef.current) {
          void storage.saveSession(latestSessionRef.current).catch(() => { });
        }
      }
    };
  }, []);

  const updateExercise = (i: number, fn: (log: ExerciseLog) => ExerciseLog) => {
    const prev = latestSessionRef.current;
    const next: WorkoutSession = {
      ...prev,
      exercises: prev.exercises.map((e, k) => (k === i ? fn(e) : e)),
    };
    latestSessionRef.current = next;
    setSession(next);
    scheduleAutosave(next);
  };

  /* ---------- current exercise ---------- */
  const current = session.exercises[pos.idx];
  const meta = getExerciseById(current.exerciseId);
  const name = current.name ?? meta?.name ?? current.exerciseId;
  const loadType = current.loadType ?? getExerciseLoadType(meta);
  const frames = meta?.media?.frames ?? [];
  const lastSets = lastPerfMap[current.exerciseId] ?? null;
  const lastNote = lastNoteMap[current.exerciseId] ?? null;
  const best = bestMap[current.exerciseId] ?? null;
  const target = parseRepTarget(current.targetReps);
  const exerciseRest = current.restSeconds ?? restSeconds;

  const lastSummary =
    lastSets && lastSets.length > 0
      ? (() => {
        if (loadType === 'time') return lastSets.map((s) => `${s.reps}s`).join(', ');
        if (loadType === 'bodyweight') return lastSets.map((s) => s.reps).join(', ');
        const w = lastSets[0].weightKg;
        return lastSets.every((s) => s.weightKg === w)
          ? `${formatWeight(w, weightUnit)} × ${lastSets.map((s) => s.reps).join(', ')}`
          : lastSets.map((s) => `${formatWeight(s.weightKg, weightUnit)}×${s.reps}`).join(', ');
      })()
      : null;

  let hint: string | null = null;
  if (lastSets && lastSets.length > 0 && lastSets.every((s) => s.reps >= target.max)) {
    if (loadType === 'weight' && meta) {
      hint = t('player.hintAddWeight', { amount: getWeightIncrementKg(meta.muscle) });
    } else if (loadType === 'assist') {
      hint = t('player.hintLessAssist');
    }
  }

  const saveClip = async (media: CapturedMedia) => {
    const asset: MediaAsset = {
      id: generateId(),
      sessionId: session.id,
      exerciseId: current.exerciseId,
      setIndex: pos.activeSet,
      kind: media.kind,
      mime: media.mime,
      durationMs: media.durationMs,
      sizeBytes: media.blob.size,
      createdAt: Date.now(),
    };
    await storage.saveMedia(asset, media.blob); // throws if the device is full
    setClips((prev) => [...prev, asset]);
  };

  const deleteClip = async (id: string) => {
    await storage.deleteMedia(id);
    setClips((prev) => prev.filter((c) => c.id !== id));
  };

  const goToExercise = (i: number) => {
    const log = latestSessionRef.current.exercises[i];
    const d = deriveView(log);
    const exName = log.name ?? getExerciseById(log.exerciseId)?.name ?? log.exerciseId;
    setRest(null);
    setShowOverview(false);
    setPlayerMessage(
      d.view === 'complete'
        ? pickMessage('exerciseDone', tone, { name: displayName, exercise: exName })
        : null
    );
    setPos({ idx: i, ...d });
  };

  /* ---------- setup handlers ---------- */
  const setupWeight = (w: number) =>
    updateExercise(pos.idx, (log) => ({
      ...log,
      sets: log.sets.map((s) => (s.done ? s : { ...s, weightKg: w })),
    }));
  const setupReps = (r: number) =>
    updateExercise(pos.idx, (log) => ({
      ...log,
      sets: log.sets.map((s) => (s.done ? s : { ...s, reps: r })),
    }));
  const setupSetCount = (n: number) =>
    updateExercise(pos.idx, (log) => {
      const sets = [...log.sets];
      while (sets.length < n) {
        const last = sets[sets.length - 1];
        sets.push({ weightKg: last.weightKg, reps: last.reps, done: false });
      }
      while (sets.length > n && sets.length > 1 && !sets[sets.length - 1].done) {
        sets.pop();
      }
      return { ...log, sets };
    });
  const setupRest = (sec: number) =>
    updateExercise(pos.idx, (log) => ({ ...log, restSeconds: sec }));
  const updateNote = (note: string) =>
    updateExercise(pos.idx, (log) => ({ ...log, note }));
  const startExercise = () => {
    const first = current.sets.findIndex((s) => !s.done);
    setPos({ ...pos, view: 'set', activeSet: Math.max(0, first) });
  };

  /* ---------- set handlers ---------- */
  const a = pos.activeSet;
  // Changing the weight on a set also updates every later set not yet done.
  const setWeightFromActive = (w: number) =>
    updateExercise(pos.idx, (log) => ({
      ...log,
      sets: log.sets.map((s, k) =>
        k === a || (k > a && !s.done) ? { ...s, weightKg: w } : s
      ),
    }));
  const setRepsActive = (r: number) =>
    updateExercise(pos.idx, (log) => {
      const prevReps = log.sets[a]?.reps;
      return {
        ...log,
        sets: log.sets.map((s, k) =>
          k === a || (k > a && !s.done && s.reps === prevReps)
            ? { ...s, reps: r }
            : s
        ),
      };
    });

  const setTypeActive = (setType: SetType) =>
    updateExercise(pos.idx, (log) => ({
      ...log,
      sets: log.sets.map((s, k) => (k === a ? { ...s, setType } : s)),
    }));

  const copyPrevSet = () => {
    if (a <= 0) return;
    updateExercise(pos.idx, (log) => {
      const prev = log.sets[a - 1];
      if (!prev) return log;
      return {
        ...log,
        sets: log.sets.map((s, k) =>
          k === a ? { ...s, weightKg: prev.weightKg, reps: prev.reps } : s
        ),
      };
    });
  };

  const finishSet = () => {
    const active = current.sets[a];
    const wasDone = active.done;
    const nextLog: ExerciseLog = wasDone
      ? current
      : {
        ...current,
        sets: current.sets.map((s, k) => {
          if (k === a) return { ...s, done: true };
          if (k > a && !s.done && loadType !== 'bodyweight' && s.weightKg === 0) {
            return { ...s, weightKg: active.weightKg, reps: active.reps };
          }
          return s;
        }),
      };
    if (!wasDone) updateExercise(pos.idx, () => nextLog);

    const nextUndone = nextLog.sets.findIndex((s) => !s.done);
    if (nextUndone === -1) {
      setRest(null);
      setPlayerMessage(
        pickMessage('exerciseDone', tone, { name: displayName, exercise: name })
      );
      setPos({ ...pos, view: 'complete' });
    } else if (wasDone) {
      setPlayerMessage(null);
      setPos({ ...pos, view: 'set', activeSet: nextUndone });
    } else {
      const sec = nextLog.restSeconds ?? restSeconds;
      setRest({ endAt: Date.now() + sec * 1000, totalMs: sec * 1000 });
      setPlayerMessage(
        pickMessage('restMotivation', tone, { name: displayName, exercise: name })
      );
      setPos({ ...pos, view: 'rest', activeSet: nextUndone });
    }
  };

  const continueFromRest = useCallback(() => {
    setRest(null);
    setPos((p) => ({ ...p, view: 'set' }));
  }, []);
  const adjustRest = useCallback((delta: number) => {
    setRest((r) =>
      r
        ? {
          endAt: r.endAt + delta * 1000,
          totalMs: Math.max(1000, r.totalMs + delta * 1000),
        }
        : r
    );
  }, []);

  const editSet = (i: number, patch: Partial<SetLog>) =>
    updateExercise(pos.idx, (log) => ({
      ...log,
      sets: log.sets.map((s, k) => (k === i ? { ...s, ...patch } : s)),
    }));
  const openHistory = async () => {
    setShowHistory(true);
    try {
      const entries = await storage.getExerciseHistory(current.exerciseId, 5);
      setHistoryEntries(entries);
    } catch {
      onStorageError();
    }
  };

  const buildExerciseLog = async (
    ex: Exercise,
    targetSets: number,
    targetReps: string
  ): Promise<ExerciseLog> => {
    const [lastSets, bestRes, noteRes] = await Promise.all([
      storage.getLastPerformance(ex.id),
      storage.getExerciseBest(ex.id),
      storage.getLastNote(ex.id),
    ]);
    setLastPerfMap((m) => ({ ...m, [ex.id]: lastSets }));
    setBestMap((m) => ({ ...m, [ex.id]: bestRes }));
    setLastNoteMap((m) => ({ ...m, [ex.id]: noteRes }));

    const parsed = parseRepTarget(targetReps);
    const sets: SetLog[] = Array.from({ length: targetSets }, (_, idx) => {
      const ref = lastSets?.[idx] ?? lastSets?.[lastSets.length - 1];
      return {
        weightKg: ref?.weightKg ?? 0,
        reps: ref?.reps ?? (parsed.isTime ? parsed.min : parsed.max),
        done: false,
      };
    });
    return {
      exerciseId: ex.id,
      targetSets,
      targetReps,
      sets,
      name: ex.name,
      muscle: ex.muscle,
      loadType: getExerciseLoadType(ex),
    };
  };

  const handlePickExercise = async (ex: Exercise) => {
    const mode = pickerMode;
    setPickerMode(null);
    if (!mode) return;
    try {
      if (mode === 'swap') {
        const log = await buildExerciseLog(
          ex,
          current.targetSets,
          current.targetReps
        );
        updateExercise(pos.idx, () => log);
        setRest(null);
        setPlayerMessage(null);
        setPos({ idx: pos.idx, view: 'setup', activeSet: 0 });
      } else {
        const log = await buildExerciseLog(ex, 3, '8-12');
        const prev = latestSessionRef.current;
        const next: WorkoutSession = {
          ...prev,
          exercises: [...prev.exercises, log],
        };
        latestSessionRef.current = next;
        setSession(next);
        scheduleAutosave(next);
        setRest(null);
        setPlayerMessage(null);
        setPos({ idx: next.exercises.length - 1, view: 'setup', activeSet: 0 });
      }
    } catch {
      onStorageError();
    }
  };

  const closeEdit = () => {
    setShowEdit(false);
    const d = deriveView(latestSessionRef.current.exercises[pos.idx]);
    if (pos.view === 'complete' && d.view !== 'complete') {
      setPlayerMessage(null);
      setPos({ idx: pos.idx, view: 'set', activeSet: d.activeSet });
    } else if (pos.view === 'set' && d.view === 'complete') {
      setPlayerMessage(
        pickMessage('exerciseDone', tone, { name: displayName, exercise: name })
      );
      setPos({ idx: pos.idx, view: 'complete', activeSet: d.activeSet });
    }
  };

  /* ---------- exit / finish ---------- */
  const handleSaveAndExit = async () => {
    closedRef.current = true;
    if (saveTimeoutRef.current) window.clearTimeout(saveTimeoutRef.current);
    try {
      await storage.saveSession(latestSessionRef.current);
    } catch {
      onStorageError();
    }
    onExitToToday();
  };

  const handleDiscard = async () => {
    closedRef.current = true;
    if (saveTimeoutRef.current) window.clearTimeout(saveTimeoutRef.current);
    try {
      await storage.deleteSession(session.id);
    } catch {
      onStorageError();
    }
    onExitToToday();
  };

  const remainingUndone = session.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => !s.done).length,
    0
  );
  const totalSets = session.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
  const progressPct = Math.round(((totalSets - remainingUndone) / Math.max(1, totalSets)) * 100);

  const finalizeWorkout = async () => {
    closedRef.current = true;
    if (saveTimeoutRef.current) window.clearTimeout(saveTimeoutRef.current);
    setRest(null);
    const completed: WorkoutSession = {
      ...latestSessionRef.current,
      status: 'completed',
      finishedAt: Date.now(),
    };
    try {
      await storage.saveSession(completed);
    } catch {
      onStorageError();
    }
    onCompleteSession(completed);
  };

  const handleFinishClick = () => {
    if (remainingUndone > 0) setShowFinishConfirm(true);
    else void finalizeWorkout();
  };

  const isLastExercise = pos.idx === session.exercises.length - 1;
  const nextExercise = isLastExercise ? null : session.exercises[pos.idx + 1];
  const nextMeta = nextExercise ? getExerciseById(nextExercise.exerciseId) : undefined;
  const nextName = nextExercise
    ? (nextExercise.name ?? nextMeta?.name ?? nextExercise.exerciseId)
    : null;

  const completeMessage = pos.view === 'complete' ? playerMessage : null;
  const restMessage = pos.view === 'rest' ? playerMessage : null;

  const overviewItems = session.exercises.map((ex) => ({
    name: ex.name ?? getExerciseById(ex.exerciseId)?.name ?? ex.exerciseId,
    done: ex.sets.filter((s) => s.done).length,
    total: ex.sets.length,
  }));

  return (
    <div
      className="flex min-h-dvh flex-col bg-bg text-ink"
      onPointerDown={unlockAudio}
    >
      <header className="sticky top-0 z-20 border-b border-line bg-bg/95 px-4 pt-3 pb-3 backdrop-blur">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowExit(true)}
            aria-label={t('player.exitTitle')}
            className="flex h-12 w-12 shrink-0 items-center justify-center liquid-ctl"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="text-center">
            <p className="text-xs font-extrabold tracking-wider text-accent uppercase">
              {sessionName(session)}
            </p>
            <p className="text-xs font-semibold text-muted">
              {t('player.exerciseProgress', {
                current: pos.idx + 1,
                total: session.exercises.length,
              })}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <SoundToggle />
            <button
              type="button"
              onClick={() => setShowOverview(true)}
              aria-label={t('player.overview')}
              className="flex h-12 w-12 shrink-0 items-center justify-center liquid-ctl"
            >
              <ListChecks className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface">
          <div
            className="h-full rounded-full bg-accent transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <button
          type="button"
          onClick={() => setCameraOpen(true)}
          className="mt-3 flex min-h-11 w-full items-center justify-center gap-2.5 rounded-2xl border border-accent/40 bg-accent/10 text-sm font-extrabold text-accent"
        >
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
          Record your workout
          {clips.length > 0 && (
            <span className="rounded-md bg-accent/20 px-1.5 py-0.5 font-mono text-[11px]">
              {clips.length}
            </span>
          )}
        </button>
      </header>

      {pos.view === 'setup' && (
        <ExerciseSetup
          key={pos.idx}
          name={name}
          exercise={meta}
          log={current}
          lastSummary={lastSummary}
          lastNote={lastNote}
          hint={hint}
          restSeconds={exerciseRest}
          tone={tone}
          displayName={displayName}
          weightUnit={weightUnit}
          onWeight={setupWeight}
          onReps={setupReps}
          onSetCount={setupSetCount}
          onRest={setupRest}
          onNote={updateNote}
          onStart={startExercise}
          onOpenDetail={() => meta && onOpenExerciseDetail(meta)}
          onOpenHistory={() => void openHistory()}
          onSwap={() => setPickerMode('swap')}
          clipCount={clips.filter((c) => c.exerciseId === current.exerciseId).length}
          onViewClips={() => setClipsOpen(true)}
        />
      )}

      {pos.view === 'set' && (
        <SetView
          key={`${pos.idx}-${pos.activeSet}`}
          name={name}
          exercise={meta}
          log={current}
          activeSet={pos.activeSet}
          lastSummary={lastSummary}
          lastNote={lastNote}
          best={best}
          tone={tone}
          displayName={displayName}
          weightUnit={weightUnit}
          onWeight={setWeightFromActive}
          onReps={setRepsActive}
          onSetType={setTypeActive}
          onNote={updateNote}
          onCopyPrevSet={copyPrevSet}
          onDone={finishSet}
          onSelectSet={(i) => setPos({ ...pos, activeSet: i })}
          onOpenDetail={() => meta && onOpenExerciseDetail(meta)}
          onOpenHistory={() => void openHistory()}
          onSwap={() => setPickerMode('swap')}
          onEditAll={() => setShowEdit(true)}
          clipCount={clips.filter((c) => c.exerciseId === current.exerciseId).length}
          onViewClips={() => setClipsOpen(true)}
          restSeconds={exerciseRest}
        />
      )}

      {pos.view === 'rest' && rest && (
        <RestView
          endAt={rest.endAt}
          totalMs={rest.totalMs}
          exerciseName={name}
          nextTitle={t('player.setOf', {
            current: pos.activeSet + 1,
            total: current.sets.length,
          })}
          nextDetail={setText(loadType, current.sets[pos.activeSet], weightUnit)}
          frames={frames}
          message={restMessage}
          onAdjust={adjustRest}
          onContinue={continueFromRest}
        />
      )}

      {pos.view === 'complete' && (
        <ExerciseComplete
          key={pos.idx}
          name={name}
          log={current}
          loadType={loadType}
          weightUnit={weightUnit}
          best={best}
          message={completeMessage}
          nextName={nextName}
          nextFrames={nextMeta?.media?.frames ?? []}
          onNext={() => (isLastExercise ? handleFinishClick() : goToExercise(pos.idx + 1))}
          onEditAll={() => setShowEdit(true)}
        />
      )}

      <EditSetsSheet
        open={showEdit}
        name={name}
        loadType={loadType}
        sets={current.sets}
        tone={tone}
        displayName={displayName}
        weightUnit={weightUnit}
        onUpdate={editSet}
        onClose={closeEdit}
      />

      <OverviewSheet
        open={showOverview}
        items={overviewItems}
        currentIdx={pos.idx}
        onSelect={goToExercise}
        onAddExercise={() => {
          setShowOverview(false);
          setPickerMode('add');
        }}
        onClose={() => setShowOverview(false)}
      />

      <ExerciseHistorySheet
        open={showHistory}
        name={name}
        loadType={loadType}
        weightUnit={weightUnit}
        entries={historyEntries}
        onClose={() => setShowHistory(false)}
      />

      {cameraOpen && (
        <CameraSheet
          title={`${name}, set ${pos.activeSet + 1}`}
          onSave={saveClip}
          onClose={() => setCameraOpen(false)}
        />
      )}

      {clipsOpen && (
        <ClipsSheet
          title={name}
          clips={clips.filter((c) => c.exerciseId === current.exerciseId)}
          onDelete={deleteClip}
          onClose={() => setClipsOpen(false)}
        />
      )}

      {pickerMode && (
        <ExercisePickerModal
          open
          mode={pickerMode}
          defaultMuscle={pickerMode === 'swap' ? (current.muscle ?? meta?.muscle) : undefined}
          excludeIds={[...session.exercises.map((e) => e.exerciseId), ...unavailableExercises]}
          onPick={(ex) => void handlePickExercise(ex)}
          onClose={() => setPickerMode(null)}
        />
      )}

      {showExit && (
        <div
          className="anim-fade fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-xs"
          onClick={() => setShowExit(false)}
        >
          <div
            className="anim-pop w-full max-w-[350px] rounded-3xl border border-line bg-surface p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-black">{t('player.exitTitle')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t('player.exitBody')}</p>
            <div className="mt-5 space-y-2.5">
              <Button full onClick={handleSaveAndExit}>
                {t('player.saveAndExit')}
              </Button>
              <button
                type="button"
                onClick={handleDiscard}
                className="min-h-12 w-full rounded-2xl border border-danger/40 bg-danger/10 text-sm font-bold text-danger"
              >
                {t('player.discardSession')}
              </button>
              <Button variant="secondary" full onClick={() => setShowExit(false)}>
                {t('player.cancel')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {showFinishConfirm && (
        <div
          className="anim-fade fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-xs"
          onClick={() => setShowFinishConfirm(false)}
        >
          <div
            className="anim-pop w-full max-w-[350px] rounded-3xl border border-line bg-surface p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-black">{t('player.finishWorkout')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {t('player.incompleteConfirm', { remaining: remainingUndone })}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Button variant="secondary" onClick={() => setShowFinishConfirm(false)}>
                {t('player.cancel')}
              </Button>
              <Button
                onClick={() => {
                  setShowFinishConfirm(false);
                  void finalizeWorkout();
                }}
              >
                {t('player.finishWorkout')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
