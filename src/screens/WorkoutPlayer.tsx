import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, Camera, Plus } from 'lucide-react';
import { SoundToggle } from '../components/SoundToggle';
import { ExerciseBlock } from '../components/player/ExerciseBlock';
import { ExerciseHistorySheet } from '../components/player/ExerciseHistorySheet';
import { ExerciseMenuSheet } from '../components/player/ExerciseMenuSheet';
import { ExercisePickerModal } from '../components/player/ExercisePickerModal';
import { PlateCalculatorSheet } from '../components/player/PlateCalculatorSheet';
import { RestBar } from '../components/player/RestBar';
import { CameraSheet, CapturedMedia } from '../components/creator/CameraSheet';
import { ClipsSheet } from '../components/creator/ClipsSheet';
import { Sheet } from '../components/ui/Sheet';
import { Button } from '../components/ui/Button';
import { sessionName } from '../utils/sessionName';
import { t } from '../i18n';
import { generateId, storage } from '../storage';
import {
  Exercise,
  ExerciseBest,
  ExerciseHistoryEntry,
  ExerciseLog,
  MediaAsset,
  SetLog,
  Tone,
  WeightUnit,
  WorkoutSession,
} from '../types/fitness';
import { pickInputRoast, pickMessage, pickZeroRoast } from '../utils/messages';
import {
  computeSessionVolumeKg,
  formatVolume,
  getExerciseById,
  getExerciseLoadType,
  getWeightIncrementKg,
  parseRepTarget,
} from '../utils/planHelpers';
import { unlockAudio } from '../utils/sound';
import { hush, say } from '../utils/coachVoice';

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

const exName = (ex: ExerciseLog) => ex.name ?? getExerciseById(ex.exerciseId)?.name ?? ex.exerciseId;

/** Live "12:34" since the workout started; ticks on its own so the page doesn't re-render each second. */
const Elapsed: React.FC<{ since: number }> = ({ since }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const s = Math.max(0, Math.floor((now - since) / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const text = h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
  return <span>{text.padStart(5, '0')}</span>;
};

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
  const [cameraFor, setCameraFor] = useState<{ idx: number; setIndex: number } | null>(null);
  const [clipsIdx, setClipsIdx] = useState<number | null>(null);
  const [rest, setRest] = useState<{ endAt: number; totalMs: number; message?: string } | null>(null);
  const [lastPerfMap, setLastPerfMap] = useState<Record<string, SetLog[] | null>>({});
  const [lastNoteMap, setLastNoteMap] = useState<Record<string, string | null>>({});
  const [bestMap, setBestMap] = useState<Record<string, ExerciseBest | null>>({});
  const [doneMsgs, setDoneMsgs] = useState<Record<string, string>>({});
  const [notesOpen, setNotesOpen] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [showExit, setShowExit] = useState(false);
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [menuIdx, setMenuIdx] = useState<number | null>(null);
  const [removeIdx, setRemoveIdx] = useState<number | null>(null);
  const [platesIdx, setPlatesIdx] = useState<number | null>(null);
  const [picker, setPicker] = useState<{ mode: 'swap' | 'add'; idx: number } | null>(null);
  const [historyIdx, setHistoryIdx] = useState<number | null>(null);
  const [historyEntries, setHistoryEntries] = useState<ExerciseHistoryEntry[]>([]);

  const saveTimeoutRef = useRef<number | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const latestSessionRef = useRef<WorkoutSession>(initialSession);
  // true once the player is closed on purpose (finish / discard / save & exit)
  const closedRef = useRef(false);

  const showToast = useCallback((msg: string | null) => {
    if (!msg) return;
    setToast(msg);
    if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(
    () => () => {
      if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    },
    []
  );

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
          void storage.saveSession(latestSessionRef.current).catch(() => {});
        }
      }
    };
  }, []);

  const commit = useCallback(
    (next: WorkoutSession) => {
      latestSessionRef.current = next;
      setSession(next);
      scheduleAutosave(next);
    },
    [scheduleAutosave]
  );

  const updateExercise = (i: number, fn: (log: ExerciseLog) => ExerciseLog) => {
    const prev = latestSessionRef.current;
    commit({ ...prev, exercises: prev.exercises.map((e, k) => (k === i ? fn(e) : e)) });
  };

  /* ---------- load "last time" for every exercise, pre-fill empty weights ---------- */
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
        if (!active) return;
        setLastPerfMap(Object.fromEntries(entries.map((e) => [e.id, e.perf])));
        setBestMap(Object.fromEntries(entries.map((e) => [e.id, e.best])));
        setLastNoteMap(Object.fromEntries(entries.map((e) => [e.id, e.note])));

        // Start every untouched exercise from the weights you used last time.
        const cur = latestSessionRef.current;
        let changed = false;
        const exercises = cur.exercises.map((ex) => {
          const perf = entries.find((e) => e.id === ex.exerciseId)?.perf;
          const lt = ex.loadType ?? getExerciseLoadType(getExerciseById(ex.exerciseId));
          if (!perf || perf.length === 0) return ex;
          if (lt !== 'weight' && lt !== 'assist') return ex;
          if (ex.sets.some((s) => s.done || s.weightKg > 0)) return ex;
          changed = true;
          return {
            ...ex,
            sets: ex.sets.map((s, k) => ({ ...s, weightKg: (perf[k] ?? perf[perf.length - 1]).weightKg })),
          };
        });
        if (changed) commit({ ...cur, exercises });
      } catch {
        onStorageError();
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      void wakeLock?.release().catch(() => {});
    };
  }, []);

  /* ---------- per-exercise helpers ---------- */
  const infoFor = (ex: ExerciseLog) => {
    const meta = getExerciseById(ex.exerciseId);
    const loadType = ex.loadType ?? getExerciseLoadType(meta);
    const lastSets = lastPerfMap[ex.exerciseId] ?? null;
    const target = parseRepTarget(ex.targetReps);
    let hint: string | null = null;
    if (lastSets && lastSets.length > 0 && lastSets.every((s) => s.reps >= target.max)) {
      if (loadType === 'weight' && meta) hint = t('player.hintAddWeight', { amount: getWeightIncrementKg(meta.muscle) });
      else if (loadType === 'assist') hint = t('player.hintLessAssist');
    }
    return { meta, loadType, lastSets, hint };
  };

  // View state only. On resume, open the first exercise with work left.
  const [selectedId, setSelectedId] = useState(() =>
    initialSession.exercises.find(ex => ex.sets.some(set => !set.done))?.exerciseId
      ?? initialSession.exercises[0]?.exerciseId
  );
  const selected = Math.max(0, session.exercises.findIndex(ex => ex.exerciseId === selectedId));
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = strip.current;
    const item = list?.children[selected] as HTMLElement | undefined;
    if (!list || !item) return;
    list.scrollLeft = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2;
    window.scrollTo(0, 0);
  }, [selected, selectedId]);

  const changeSet = (i: number, k: number, patch: Partial<SetLog>) =>
    updateExercise(i, (log) => ({
      ...log,
      sets: log.sets.map((s, n) => (n === k ? { ...s, ...patch } : s)),
    }));

  const toggleDone = (i: number, k: number) => {
    const sess = latestSessionRef.current;
    const log = sess.exercises[i];
    const s = log.sets[k];
    const { loadType } = infoFor(log);

    if (s.done) {
      changeSet(i, k, { done: false });
      setRest(null);
      hush();
      return;
    }

    const repKind = loadType === 'time' ? 'seconds' : 'reps';
    if (s.reps <= 0) {
      showToast(pickZeroRoast(repKind, tone, displayName));
      return;
    }
    if (loadType === 'weight' && s.weightKg <= 0) {
      showToast(pickZeroRoast('weight', tone, displayName));
      return;
    }

    try {
      navigator.vibrate?.(18);
    } catch {
      // not supported
    }

    const sets = log.sets.map((x, n) => {
      if (n === k) return { ...x, done: true };
      // Later sets with no weight yet start from this one
      if (n > k && !x.done && (loadType === 'weight' || loadType === 'assist') && x.weightKg === 0) {
        return { ...x, weightKg: s.weightKg };
      }
      return x;
    });
    const nextLog: ExerciseLog = { ...log, sets };
    updateExercise(i, () => nextLog);

    const exerciseDone = sets.every((x) => x.done);
    const workoutDone = sess.exercises.every((e, n) => (n === i ? exerciseDone : e.sets.every((x) => x.done)));
    const name = exName(log);

    const doneLine = exerciseDone ? pickMessage('exerciseDone', tone, { name: displayName, exercise: name }) : null;
    if (exerciseDone) {
      setDoneMsgs((m) => ({ ...m, [log.exerciseId]: doneLine ?? '' }));
      const next = sess.exercises.find((e, n) => n > i && e.sets.some((x) => !x.done));
      if (next) setSelectedId(next.exerciseId);
    }

    if (workoutDone) {
      setRest(null);
      hush(); // the summary screen speaks the finishing line
    } else {
      const sec = log.restSeconds ?? restSeconds;
      // One line at a time: a finished exercise gets its "done" line, other sets a rest line.
      const line = doneLine ?? pickMessage('restMotivation', tone, { name: displayName, exercise: name });
      say(line);
      setRest({
        endAt: Date.now() + sec * 1000,
        totalMs: sec * 1000,
        message: line ?? undefined,
      });
    }
  };

  const addSet = (i: number) =>
    updateExercise(i, (log) => {
      const last = log.sets[log.sets.length - 1];
      return {
        ...log,
        sets: [...log.sets, { weightKg: last?.weightKg ?? 0, reps: last?.reps ?? 10, done: false, setType: undefined }],
      };
    });

  const adjustRest = useCallback((delta: number) => {
    setRest((r) => (r ? { ...r, endAt: r.endAt + delta * 1000, totalMs: Math.max(1000, r.totalMs + delta * 1000) } : r));
  }, []);
  const endRest = useCallback(() => {
    hush();
    setRest(null);
  }, []);
  useEffect(() => hush, []); // leaving the workout fades the voice out

  const tooBig = (kind: 'weight' | 'reps' | 'seconds', attempted: number) =>
    showToast(pickInputRoast(kind, attempted, tone, displayName, weightUnit));

  /* ---------- clips ---------- */
  const cameraTarget = () => ({
    idx: selected,
    setIndex: Math.max(0, session.exercises[selected].sets.findIndex(set => !set.done)),
  });

  const saveClip = async (media: CapturedMedia) => {
    if (!cameraFor) return;
    const ex = latestSessionRef.current.exercises[cameraFor.idx];
    const asset: MediaAsset = {
      id: generateId(),
      sessionId: session.id,
      exerciseId: ex.exerciseId,
      setIndex: cameraFor.setIndex,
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

  /* ---------- history, swap, add, remove ---------- */
  const openHistory = async (i: number) => {
    setHistoryIdx(i);
    setHistoryEntries([]);
    try {
      setHistoryEntries(await storage.getExerciseHistory(session.exercises[i].exerciseId, 5));
    } catch {
      onStorageError();
    }
  };

  const buildExerciseLog = async (ex: Exercise, targetSets: number, targetReps: string): Promise<ExerciseLog> => {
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
    const p = picker;
    setPicker(null);
    if (!p) return;
    try {
      if (p.mode === 'swap') {
        const old = latestSessionRef.current.exercises[p.idx];
        const log = await buildExerciseLog(ex, old.targetSets, old.targetReps);
        updateExercise(p.idx, () => log);
        setRest(null);
        setSelectedId(log.exerciseId);
      } else {
        const log = await buildExerciseLog(ex, 3, '8-12');
        const prev = latestSessionRef.current;
        commit({ ...prev, exercises: [...prev.exercises, log] });
        setSelectedId(log.exerciseId);
      }
    } catch {
      onStorageError();
    }
  };

  const removeExercise = (i: number) => {
    const prev = latestSessionRef.current;
    if (prev.exercises.length <= 1) return;
    setSelectedId(prev.exercises[i + 1]?.exerciseId ?? prev.exercises[i - 1].exerciseId);
    commit({ ...prev, exercises: prev.exercises.filter((_, k) => k !== i) });
    setRest(null);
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

  const totalSets = session.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
  const doneSets = session.exercises.reduce((acc, ex) => acc + ex.sets.filter((s) => s.done).length, 0);
  const remainingUndone = totalSets - doneSets;
  const volume = formatVolume(computeSessionVolumeKg(session), weightUnit).split(' ')[0];
  const progressPct = Math.round((doneSets / Math.max(1, totalSets)) * 100);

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

  /* ---------- menu targets ---------- */
  const menuLog = menuIdx !== null ? session.exercises[menuIdx] : undefined;
  const menuInfo = menuLog ? infoFor(menuLog) : null;
  const closeMenu = () => setMenuIdx(null);
  const clipsLog = clipsIdx !== null ? session.exercises[clipsIdx] : undefined;
  const historyLog = historyIdx !== null ? session.exercises[historyIdx] : undefined;
  const platesLog = platesIdx !== null ? session.exercises[platesIdx] : undefined;

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-ink" onPointerDown={unlockAudio}>
      <header className="sticky top-[env(safe-area-inset-top)] z-20 bg-bg px-4 pt-1">
        <div className="-mx-2 flex items-center">
          <button
            type="button"
            onClick={() => setShowExit(true)}
            aria-label={t('player.exitTitle')}
            className="flex h-11 w-11 shrink-0 items-center justify-center"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="truncate font-body text-xs font-medium text-muted">{sessionName(session)}</h1>
            <div className="font-display text-[28px] leading-none font-bold tabular-nums">
              <Elapsed since={session.startedAt} />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCameraFor(cameraTarget())}
            disabled={!session.exercises.length}
            aria-label="Record your workout"
            className="relative flex h-11 w-11 shrink-0 items-center justify-center"
          >
            <Camera className="h-5 w-5" />
            {clips.length > 0 && (
              <span className="absolute top-0 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 font-mono text-xs font-black text-accent-ink">
                {clips.length}
              </span>
            )}
          </button>
          {tone !== 'off' && <SoundToggle />}
          <button
            type="button"
            onClick={handleFinishClick}
            className="h-11 shrink-0 px-2 text-sm font-bold text-accent"
          >
            Finish
          </button>
        </div>
        <div ref={strip} role="group" aria-label="Exercises"
          className="relative mt-2 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {session.exercises.map((exercise, index) => {
            const count = exercise.sets.filter(set => set.done).length;
            const total = exercise.sets.length;
            return (
              <button key={exercise.exerciseId} type="button" aria-pressed={selected === index}
                aria-label={`Show ${exName(exercise)}, ${count} of ${total} sets`}
                onClick={() => setSelectedId(exercise.exerciseId)}
                className="flex min-h-11 min-w-24 grow shrink-0 flex-col gap-2 text-xs font-semibold text-muted aria-pressed:text-ink">
                <span className={`h-1 w-full overflow-hidden rounded-full ${selected === index ? 'bg-accent/25' : 'bg-line'}`}>
                  <span className="block h-full origin-left rounded-full bg-signal motion-safe:transition-transform motion-safe:duration-200"
                    style={{ transform: `scaleX(${count / Math.max(1, total)})` }} />
                </span>
                <span className="max-w-44 truncate text-left">{exName(exercise)}</span>
              </button>
            );
          })}
        </div>
      </header>

      {toast && (
        <div
          role="status"
          className="anim-pop fixed inset-x-3 top-24 z-30 mx-auto flex max-w-[456px] items-start gap-2 rounded-2xl border border-danger/40 bg-surface px-3.5 py-2.5 text-xs font-bold text-danger shadow-lg"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <main className="mx-auto w-full max-w-[480px] flex-1 px-4 pb-[calc(9rem+env(safe-area-inset-bottom)+var(--music-height,0px)+var(--spotify-height,0px))]">
        {session.exercises.map((ex, i) => {
          if (i !== selected) return null;
          const { meta, loadType, lastSets, hint } = infoFor(ex);
          return (
            <ExerciseBlock
              key={ex.exerciseId}
              id={`ex-${ex.exerciseId}`}
              log={ex}
              meta={meta}
              name={exName(ex)}
              loadType={loadType}
              weightUnit={weightUnit}
              lastSets={lastSets}
              lastNote={lastNoteMap[ex.exerciseId] ?? null}
              best={bestMap[ex.exerciseId] ?? null}
              hint={hint}
              restSeconds={ex.restSeconds ?? restSeconds}
              doneMessage={doneMsgs[ex.exerciseId] ?? null}
              noteOpen={!!notesOpen[ex.exerciseId]}
              onOpenDetail={() => meta && onOpenExerciseDetail(meta)}
              onHistory={() => void openHistory(i)}
              onShowNote={() => setNotesOpen(m => ({ ...m, [ex.exerciseId]: true }))}
              onOpenMenu={() => setMenuIdx(i)}
              onChangeSet={(k, patch) => changeSet(i, k, patch)}
              onToggleDone={(k) => toggleDone(i, k)}
              onAddSet={() => addSet(i)}
              onNote={(note) => updateExercise(i, (log) => ({ ...log, note }))}
              onTooBig={tooBig}
            />
          );
        })}

        <button
          type="button"
          onClick={() => setPicker({ mode: 'add', idx: session.exercises.length })}
          className="flex min-h-12 w-full items-center gap-2 border-b border-line text-sm font-semibold active:bg-elevated"
        >
          <Plus className="h-4 w-4" strokeWidth={2.6} /> Add exercise
        </button>
        <div className="mt-3 flex justify-between text-xs font-medium text-muted">
          <span>{doneSets} / {totalSets} sets</span>
          <span>{volume} {weightUnit} lifted</span>
        </div>
        <progress className="sr-only" aria-label="Workout progress" value={progressPct} max={100} />
      </main>

      {rest && (
        <RestBar
          key={rest.endAt - rest.totalMs}
          endAt={rest.endAt}
          totalMs={rest.totalMs}
          message={rest.message}
          onAdjust={adjustRest}
          onDone={endRest}
        />
      )}

      {menuLog && menuInfo && menuIdx !== null && (
        <ExerciseMenuSheet
          name={exName(menuLog)}
          restSeconds={menuLog.restSeconds ?? restSeconds}
          hasForm={!!menuInfo.meta}
          hasPlates={menuInfo.loadType === 'weight' && menuInfo.meta?.equipment === 'barbell'}
          clipCount={clips.filter((c) => c.exerciseId === menuLog.exerciseId).length}
          canRemove={session.exercises.length > 1}
          onClose={closeMenu}
          onForm={() => {
            closeMenu();
            if (menuInfo.meta) onOpenExerciseDetail(menuInfo.meta);
          }}
          onHistory={() => {
            closeMenu();
            void openHistory(menuIdx);
          }}
          onSwap={() => {
            closeMenu();
            setPicker({ mode: 'swap', idx: menuIdx });
          }}
          onNote={() => {
            closeMenu();
            setNotesOpen((m) => ({ ...m, [menuLog.exerciseId]: true }));
          }}
          onPlates={() => {
            closeMenu();
            setPlatesIdx(menuIdx);
          }}
          onRecord={() => {
            closeMenu();
            setCameraFor({ idx: menuIdx, setIndex: Math.max(0, menuLog.sets.findIndex((s) => !s.done)) });
          }}
          onClips={() => {
            closeMenu();
            setClipsIdx(menuIdx);
          }}
          onRest={(sec) => updateExercise(menuIdx, (log) => ({ ...log, restSeconds: sec }))}
          onRemove={() => {
            closeMenu();
            if (menuLog.sets.some((s) => s.done)) setRemoveIdx(menuIdx);
            else removeExercise(menuIdx);
          }}
        />
      )}

      {historyLog && (
        <ExerciseHistorySheet
          open
          name={exName(historyLog)}
          loadType={infoFor(historyLog).loadType}
          weightUnit={weightUnit}
          entries={historyEntries}
          onClose={() => setHistoryIdx(null)}
        />
      )}

      {platesLog && (
        <PlateCalculatorSheet
          open
          weightKg={Math.max(...platesLog.sets.map((s) => s.weightKg), 0)}
          unit={weightUnit}
          onClose={() => setPlatesIdx(null)}
        />
      )}

      {cameraFor && session.exercises[cameraFor.idx] && (
        <CameraSheet
          title={`${exName(session.exercises[cameraFor.idx])}, set ${cameraFor.setIndex + 1}`}
          onSave={saveClip}
          onClose={() => setCameraFor(null)}
        />
      )}

      {clipsLog && (
        <ClipsSheet
          title={exName(clipsLog)}
          clips={clips.filter((c) => c.exerciseId === clipsLog.exerciseId)}
          onDelete={deleteClip}
          onClose={() => setClipsIdx(null)}
        />
      )}

      {picker && (
        <ExercisePickerModal
          open
          mode={picker.mode}
          defaultMuscle={
            picker.mode === 'swap'
              ? (session.exercises[picker.idx]?.muscle ?? getExerciseById(session.exercises[picker.idx]?.exerciseId)?.muscle)
              : undefined
          }
          excludeIds={[...session.exercises.map((e) => e.exerciseId), ...unavailableExercises]}
          onPick={(ex) => void handlePickExercise(ex)}
          onClose={() => setPicker(null)}
        />
      )}

      {removeIdx !== null && session.exercises[removeIdx] && (
        <div className="anim-fade fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-xs" onClick={() => setRemoveIdx(null)}>
          <div className="anim-pop w-full max-w-[350px] rounded-3xl border border-line bg-surface p-5" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-black">Remove {exName(session.exercises[removeIdx])}?</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">The sets you already logged for it will be removed from this workout.</p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Button variant="secondary" onClick={() => setRemoveIdx(null)}>
                {t('player.cancel')}
              </Button>
              <Button
                onClick={() => {
                  removeExercise(removeIdx);
                  setRemoveIdx(null);
                }}
              >
                Remove
              </Button>
            </div>
          </div>
        </div>
      )}

      {showExit && (
        <Sheet label={t('player.exitTitle')} onClose={() => setShowExit(false)}>
          <h2 className="text-lg font-black">{t('player.exitTitle')}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t('player.exitBody')}</p>
          <div className="mt-5 space-y-2.5">
            <Button full onClick={handleSaveAndExit}>
              {t('player.saveAndExit')}
            </Button>
            <button
              type="button"
              onClick={handleDiscard}
              className="min-h-12 w-full rounded-2xl border border-line text-sm font-bold text-danger"
            >
              {t('player.discardSession')}
            </button>
            <Button variant="ghost" full onClick={() => setShowExit(false)}>
              {t('player.cancel')}
            </Button>
          </div>
        </Sheet>
      )}

      {showFinishConfirm && (
        <div className="anim-fade fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-xs" onClick={() => setShowFinishConfirm(false)}>
          <div className="anim-pop w-full max-w-[350px] rounded-3xl border border-line bg-surface p-5" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-black">{t('player.finishWorkout')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t('player.incompleteConfirm', { remaining: remainingUndone })}</p>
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
