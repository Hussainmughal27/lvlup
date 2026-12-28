import { MiniPlayer } from './components/MiniPlayer';
import { SpotifyDock } from './components/SpotifyDock';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExerciseDetailSheet } from './components/ExerciseDetailSheet';
import { TAB_PATHS, TabBar } from './components/TabBar';
import { t } from './i18n';
import { navigate, useRoute } from './router';
import { FinishSummary } from './screens/FinishSummary';
import { Analytics } from './screens/Analytics';
import { getTheme, saveTheme, themeInfo } from './utils/theme';
import { PaywallHost } from './components/PaywallSheet';
import { Discover } from './screens/Discover';
import { Home } from './screens/Home';
import { Nutrition } from './screens/Nutrition';
import { ProfileInput, Welcome } from './screens/Welcome';
import { Profile } from './screens/Profile';
import { Train } from './screens/Train';
import { Music } from './screens/Music';
import { RoutinesPage } from './screens/RoutinesPage';
import { BuildPlan } from './screens/BuildPlan';
import { Plan } from './screens/Plan';
import { Exercises } from './screens/Exercises';
import { PageHeader } from './components/ui/PageHeader';
import { ExercisePickerModal } from './components/player/ExercisePickerModal';
import { WorkoutPlayer } from './screens/WorkoutPlayer';
import {
  generateId,
  getLocalDateISO,
  getNextMondayISO,
  normalizeSettings,
  storage,
} from './storage';
import {
  AchievementState,
  Exercise,
  ExerciseLog,
  Routine,
  SetLog,
  UserSettings,
  WorkoutSession,
  XPEvent,
} from './types/fitness';
import { levelFromXP } from './utils/level';
import { programFromRoutine, programToPlan } from './utils/program';
import { AwardResult, awardForSession, backfillProgression } from './utils/progression';
import { totalXP } from './utils/xp';
import {
  getExerciseById,
  getExerciseLoadType,
  deloadWeightKg,
  getProgramProgress,
  getSessionPlan,
  isDeloadWeek,
  getTodayWeekdayKey,
  parseRepTarget,
  PLAN,
  sessionLabel,
  setActivePlan,
  getWeekDates,
} from './utils/planHelpers';

export function App() {
  const path = useRoute();

  const [settings, setSettings] = useState<UserSettings>(() =>
    normalizeSettings({ startDate: getNextMondayISO() })
  );
  const [ready, setReady] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [inProgressSession, setInProgressSession] = useState<
    WorkoutSession | undefined
  >(undefined);
  const [activePlayerSession, setActivePlayerSession] =
    useState<WorkoutSession | null>(null);
  const [summarySession, setSummarySession] = useState<WorkoutSession | null>(null);
  const [summaryAward, setSummaryAward] = useState<AwardResult | null>(null);
  const [xpEvents, setXpEvents] = useState<XPEvent[]>([]);
  const [achievements, setAchievements] = useState<AchievementState[]>([]);
  const [storageError, setStorageError] = useState<boolean>(false);

  // Synchronous mirrors of "is there a session to show", so route guards
  // never race against React state updates.
  const hasPlayerRef = useRef(false);
  const hasSummaryRef = useRef(false);
  const startingRef = useRef(false);
  const prevPathRef = useRef(path);

  const handleStorageError = useCallback(() => setStorageError(true), []);

  // Every screen reads the plan from planHelpers. Point it at the person's own program
  // (or the built-in one) before anything below renders.
  const programPlan = useMemo(
    () => (settings.program ? programToPlan(settings.program) : null),
    [settings.program]
  );
  setActivePlan(programPlan?.plan ?? null, programPlan?.labels);

  const refreshState = useCallback(async () => {
    try {
      const loadedSettings = await storage.getSettings();
      const [inProg, history, xp, unlocked] = await Promise.all([
        storage.getInProgressSession(),
        storage.listSessions(),
        storage.listXPEvents(),
        storage.listAchievements(),
      ]);
      setSettings(loadedSettings);
      setInProgressSession(inProg);
      setSessions(history);
      setXpEvents(xp);
      setAchievements(unlocked);
    } catch {
      setStorageError(true);
    } finally {
      setReady(true);
    }
  }, []);

  // People who trained before XP existed (or restored an old backup) get XP
  // for their past workouts, once. Runs on launch and after a restore, never
  // while a workout is being finished.
  const runBackfill = useCallback(async () => {
    try {
      await backfillProgression(await storage.getSettings());
    } catch {
      // XP is a bonus: never block the app on it
    }
  }, []);

  // Without Pro, only the free theme and font are used (covers switching Pro off, or an old backup)
  useEffect(() => {
    if (!ready || settings.isPro) return;
    const cur = getTheme();
    const fixed = {
      ...cur,
      theme: themeInfo(cur.theme).pro ? ('solid' as const) : cur.theme,
      font: cur.font === 'athletic' ? cur.font : ('athletic' as const),
    };
    if (fixed.theme !== cur.theme || fixed.font !== cur.font) saveTheme(fixed);
  }, [ready, settings.isPro]);

  useEffect(() => {
    navigator.storage?.persist?.().catch(() => {});
    void runBackfill().then(refreshState);
  }, [refreshState, runBackfill]);

  // Route guards + cleanup when leaving the player / summary screens
  useEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = path;

    if (prev === '/workout' && path !== '/workout') {
      hasPlayerRef.current = false;
      setActivePlayerSession(null);
      void refreshState();
    }
    if (prev === '/summary' && path !== '/summary') {
      hasSummaryRef.current = false;
      setSummarySession(null);
      void refreshState();
    }
    if (path === '/workout' && !hasPlayerRef.current) {
      navigate('/', { replace: true });
    }
    if (path === '/summary' && !hasSummaryRef.current) {
      navigate('/', { replace: true });
    }
  }, [path, refreshState]);

  // First launch (or after a reset): send the user through the welcome flow
  useEffect(() => {
    if (!ready) return;
    if (!settings.onboarded && path !== '/welcome') {
      navigate('/welcome', { replace: true });
    } else if (settings.onboarded && path === '/welcome') {
      navigate('/', { replace: true });
    }
  }, [ready, settings.onboarded, path]);

  // Pro: open on the page the person picked. Only on launch, and only from the plain Home address.
  const startRedirected = useRef(false);
  useEffect(() => {
    if (!ready || startRedirected.current) return;
    startRedirected.current = true;
    if (settings.isPro && settings.onboarded && path === '/' && settings.startPage !== 'home') {
      const target = { workout: '/train', analytics: '/analytics', profile: '/profile' } as const;
      navigate(target[settings.startPage], { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const saveSettings = async (updated: UserSettings) => {
    setSettings(updated);
    try {
      await storage.saveSettings(updated);
    } catch {
      setStorageError(true);
    }
  };

  // The program counts weeks from the Monday of this week, so today is already part of week 1.
  const thisMondayISO = () => getWeekDates(new Date())[0].iso;

  const handleOnboardingComplete = async (profile: ProfileInput) => {
    await saveSettings({
      ...settings,
      ...profile,
      // No plan is made for you: you start a workout, build a routine or pick one
      program: null,
      startDate: thisMondayISO(),
      onboarded: true,
    });
    navigate('/', { replace: true });
  };

  // "Use as my program" on a routine or a generated plan
  const handleUseAsProgram = (routine: Routine, weekdays?: number[]) => {
    const days = weekdays && weekdays.length === routine.days.length ? weekdays : settings.trainWeekdays;
    void saveSettings({
      ...settings,
      program: programFromRoutine(routine, settings.goal, days),
      ...(days ? { trainWeekdays: days } : {}),
      startDate: thisMondayISO(),
    });
    navigate('/plan');
  };

  const saveCustomRoutine = (routine: Routine) => {
    const list = settings.customRoutines;
    const exists = list.some((r) => r.id === routine.id);
    void saveSettings({
      ...settings,
      customRoutines: exists ? list.map((r) => (r.id === routine.id ? routine : r)) : [routine, ...list],
    });
  };

  // "Start empty workout": pick a first exercise, more can be added inside the player.
  const [emptyPicker, setEmptyPicker] = useState(false);
  const startEmpty = () => {
    if (inProgressSession) {
      openPlayer(inProgressSession);
      return;
    }
    setEmptyPicker(true);
  };

  const handleResetAll = async () => {
    try {
      await storage.clearAll();
    } catch {
      setStorageError(true);
    }
    await refreshState();
  };

  const openPlayer = (session: WorkoutSession) => {
    hasPlayerRef.current = true;
    setActivePlayerSession(session);
    navigate('/workout');
  };

  const handleStartWorkout = async (overrideSessionKey?: string) => {
    if (inProgressSession) {
      openPlayer(inProgressSession);
      return;
    }
    if (startingRef.current) return;

    const today = new Date();
    const sessionKey =
      overrideSessionKey ?? PLAN.week_template[getTodayWeekdayKey(today)];
    if (!sessionKey || sessionKey === 'rest' || !PLAN.days[sessionKey]) return;

    const { weekNumber } = getProgramProgress(settings.startDate, today);
    await beginSession(sessionKey, getSessionPlan(sessionKey, weekNumber), {
      // A program of your own names its sessions itself, so the name is kept with the workout
      ...(settings.program ? { title: sessionLabel(sessionKey) } : {}),
      deload: isDeloadWeek(weekNumber),
    });
  };

  // A ready made routine from the Explore list. No deload weeks: those belong to the program.
  const handleStartRoutine = async (routine: Routine, dayIndex: number) => {
    if (inProgressSession) {
      openPlayer(inProgressSession);
      return;
    }
    const day = routine.days[dayIndex];
    if (!day) return;
    const planned = day.exercises.filter(
      (e) => !settings.unavailableExercises.includes(e.exerciseId)
    );
    if (planned.length === 0) return;
    await beginSession(`routine:${routine.id}`, planned, {
      title: `${routine.name} · ${day.name}`,
      deload: false,
    });
  };

  const beginSession = async (
    sessionKey: string,
    planned: { exerciseId: string; sets: number; reps: string }[],
    opts: { title?: string; deload: boolean }
  ) => {
    if (startingRef.current) return;
    const today = new Date();
    startingRef.current = true;
    try {
      const { weekNumber } = getProgramProgress(settings.startDate, today);
      const deload = opts.deload;

      const exercises: ExerciseLog[] = await Promise.all(
        planned.map(async (item) => {
          const lastSets = await storage.getLastPerformance(item.exerciseId);
          const target = parseRepTarget(item.reps);
          const meta = getExerciseById(item.exerciseId);
          const sets: SetLog[] = Array.from({ length: item.sets }, (_, idx) => {
            const ref = lastSets?.[idx] ?? lastSets?.[lastSets.length - 1];
            return {
              weightKg:
                deload && getExerciseLoadType(meta) === 'weight'
                  ? deloadWeightKg(ref?.weightKg ?? 0)
                  : (ref?.weightKg ?? 0),
              reps: ref?.reps ?? (target.isTime ? target.min : target.max),
              done: false,
            };
          });
          return {
            exerciseId: item.exerciseId,
            targetSets: item.sets,
            targetReps: item.reps,
            sets,
            name: meta?.name,
            muscle: meta?.muscle,
            loadType: getExerciseLoadType(meta),
          };
        })
      );

      const newSession: WorkoutSession = {
        id: generateId(),
        date: getLocalDateISO(today),
        sessionKey,
        ...(opts.title ? { title: opts.title } : {}),
        weekNumber,
        status: 'in_progress',
        startedAt: Date.now(),
        exercises,
      };

      await storage.saveSession(newSession);
      setInProgressSession(newSession);
      openPlayer(newSession);
    } catch {
      setStorageError(true);
    } finally {
      startingRef.current = false;
    }
  };

  const isTab =
    TAB_PATHS.includes(path) ||
    ['/discover', '/music', '/routines', '/build', '/plan', '/exercises'].includes(path);

  if (!ready) {
    return <div className="min-h-dvh bg-bg" />;
  }

  return (
    <div className="app-shell mx-auto min-h-dvh w-full max-w-[480px] bg-bg pt-[env(safe-area-inset-top)] text-ink shadow-2xl">
      {storageError && (
        <div className="bg-danger/20 px-4 py-2 text-center text-xs font-semibold text-danger">
          {t('errors.storage')}
        </div>
      )}

      {path === '/welcome' ? (
        <Welcome initial={settings} onComplete={handleOnboardingComplete} />
      ) : path === '/workout' ? (
        activePlayerSession && (
          <WorkoutPlayer
            key={activePlayerSession.id}
            initialSession={activePlayerSession}
            restSeconds={settings.restSeconds}
            tone={settings.coach ? settings.tone : 'off'}
            displayName={settings.displayName}
            weightUnit={settings.weightUnit}
            unavailableExercises={settings.unavailableExercises}
            onOpenExerciseDetail={setSelectedExercise}
            onCompleteSession={(completed) => {
              hasSummaryRef.current = true;
              setSummarySession(completed);
              setSummaryAward(null);
              navigate('/summary', { replace: true });
              // XP is paid after the workout is saved. If this fails the
              // workout is still safe, it just shows no XP card.
              void awardForSession(completed, settings)
                .then(setSummaryAward)
                .catch(() => {});
            }}
            onExitToToday={() => navigate('/', { replace: true })}
            onStorageError={handleStorageError}
          />
        )
      ) : path === '/summary' ? (
        summarySession && (
          <FinishSummary
            session={summarySession}
            tone={settings.coach ? settings.tone : 'off'}
            displayName={settings.displayName}
            weightUnit={settings.weightUnit}
            award={summaryAward}
            onBackToToday={() => navigate('/', { replace: true })}
          />
        )
      ) : (
        <>
          <main key={path} className="anim-page">
            {path === '/' && (
              <Home
                settings={settings}
                sessions={sessions}
                levelInfo={levelFromXP(totalXP(xpEvents))}
                achievements={achievements}
                inProgressSession={inProgressSession}
                onStartWorkout={handleStartWorkout}
                onStartEmpty={startEmpty}
                onUpdateSettings={(patch) => void saveSettings({ ...settings, ...patch })}
              />
            )}
            {path === '/train' && (
              <Train
                onUseAsProgram={handleUseAsProgram}
                onSelectExercise={setSelectedExercise}
                activeSession={inProgressSession}
                settings={settings}
                sessions={sessions}
                onStartToday={() => void handleStartWorkout()}
                onStartEmpty={startEmpty}
                onStartRoutine={(routine, dayIndex) => void handleStartRoutine(routine, dayIndex)}
                onUpdateSettings={(patch) => void saveSettings({ ...settings, ...patch })}
              />
            )}
            {path === '/routines' && (
              <RoutinesPage
                settings={settings}
                onStartRoutine={(routine, dayIndex) => void handleStartRoutine(routine, dayIndex)}
                onUseAsProgram={handleUseAsProgram}
              />
            )}
            {path === '/build' && (
              <BuildPlan
                settings={settings}
                onStartRoutine={(routine, dayIndex) => void handleStartRoutine(routine, dayIndex)}
                onUseAsProgram={handleUseAsProgram}
                onSaveRoutine={saveCustomRoutine}
              />
            )}
            {path === '/plan' && (
              <div className="space-y-4 px-4 pt-4 tab-page">
                <PageHeader title="My plan" back="/train" />
                <Plan
                  settings={settings}
                  onSelectExercise={setSelectedExercise}
                  onUpdateProgram={(program) => void saveSettings({ ...settings, program })}
                  onChangeProgram={() => navigate('/routines')}
                  embedded
                />
              </div>
            )}
            {path === '/exercises' && (
              <div className="space-y-4 px-4 pt-4 tab-page">
                <PageHeader title="Exercises" back="/train" />
                <Exercises
                  onSelectExercise={setSelectedExercise}
                  unavailable={settings.unavailableExercises}
                  embedded
                />
              </div>
            )}
            {path === '/analytics' && (
              <Analytics
                settings={settings}
                sessions={sessions}
                onUpdateProfile={(patch) => saveSettings({ ...settings, ...patch })}
              />
            )}
            {path === '/discover' && <Discover />}
            {path === '/music' && <Music />}
            {(path === '/nutrition' || path === '/food') && (
              <Nutrition
                page={path === '/food' ? 'add' : 'log'}
                settings={settings}
                onUpdateSettings={(patch) => void saveSettings({ ...settings, ...patch })}
              />
            )}
            {path === '/profile' && (
              <Profile
                settings={settings}
                levelInfo={levelFromXP(totalXP(xpEvents))}
                achievements={achievements}
                sessions={sessions}
                onUpdateStartDate={(d) => saveSettings({ ...settings, startDate: d })}
                onUpdateRestSeconds={(s) =>
                  saveSettings({ ...settings, restSeconds: s })
                }
                onUpdateProfile={(patch) => saveSettings({ ...settings, ...patch })}
                onResetAll={handleResetAll}
                onDataRestored={async () => {
                  await runBackfill();
                  await refreshState();
                }}
                onStorageError={handleStorageError}
              />
            )}
          </main>
          {isTab && <TabBar current={path} />}
        </>
      )}

      {path !== '/welcome' && path !== '/summary' && path !== '/music' && (
        <MiniPlayer key={path} aboveTabs={isTab} />
      )}

      {path !== '/welcome' && <SpotifyDock aboveTabs={isTab} hidden={path === '/summary'} />}

      <ExercisePickerModal
        open={emptyPicker}
        mode="add"
        onClose={() => setEmptyPicker(false)}
        onPick={(exercise) => {
          setEmptyPicker(false);
          void beginSession('empty', [{ exerciseId: exercise.id, sets: 3, reps: '8-12' }], {
            title: 'Workout',
            deload: false,
          });
        }}
      />
      <ExerciseDetailSheet
        exercise={selectedExercise}
        onClose={() => setSelectedExercise(null)}
      />
      <PaywallHost
        isPro={settings.isPro}
        onSetPro={(isPro) => void saveSettings({ ...settings, isPro })}
      />
    </div>
  );
}

export default App;
