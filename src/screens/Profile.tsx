import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, Bell, ChevronRight, Database, Dumbbell, Info, Smartphone, UserRound, Download, Palette, RefreshCw, Settings as SettingsIcon, ShieldCheck, Trophy, Upload, SquarePen } from 'lucide-react';
import { SpeakButton } from '../components/SpeakButton';
import { SpokenText } from '../components/SpokenText';
import { Button } from '../components/ui/Button';
import { SectionTitle } from '../components/ui/Card';
import { AchievementsSheet } from '../components/AchievementsSheet';
import { Row } from '../components/ui/Row';
import { ThemeCard } from '../components/ThemeCard';
import { ReminderCard } from '../components/ReminderCard';
import { LegalPage } from '../components/LegalPage';
import { getTheme, themeInfo } from '../utils/theme';
import { openPaywall, PRO_PREVIEW } from '../utils/paywall';
import { ProBadge } from '../components/PaywallSheet';
import { ACHIEVEMENTS } from '../utils/achievements';
import { ClipStorageCard } from '../components/creator/ClipStorageCard';
import { goalLabel } from '../utils/planGenerator';
import { defaultWeekdays, rescheduleProgram } from '../utils/program';
import { WeekdayPicker } from '../components/WeekdayPicker';
import { MyGymSheet } from '../components/MyGymSheet';
import { HistoryCalendar } from '../components/HistoryCalendar';
import { computeStreak } from '../utils/streak';
import { EXERCISES, PLAN } from '../utils/planHelpers';
import { LevelInfo } from '../utils/level';
import { t } from '../i18n';
import { getLocalDateISO, storage } from '../storage';
import {
  AchievementState,
  BackupPayload,
  Goal,
  StartPage,
  Tone,
  UserSettings,
  WeightUnit,
  WorkoutSession,
} from '../types/fitness';
import { messageClip } from '../utils/audio';
import { MessageKind, pickMessage } from '../utils/messages';
import { cleanName, LIMITS, parseBounded } from '../utils/profile';

interface ProfileProps {
  settings: UserSettings;
  levelInfo: LevelInfo;
  achievements: AchievementState[];
  sessions: WorkoutSession[];
  onUpdateStartDate: (date: string) => void;
  onUpdateRestSeconds: (seconds: number) => void;
  onUpdateProfile: (
    patch: Partial<
      Pick<
        UserSettings,
        | 'displayName'
        | 'ageYears'
        | 'heightCm'
        | 'weightKg'
        | 'goal'
        | 'tone'
        | 'lastBackupAt'
        | 'unavailableExercises'
        | 'weightUnit'
        | 'sex'
        | 'experience'
        | 'trainingDays'
        | 'trainWeekdays'
        | 'program'
        | 'bodyLog'
        | 'reminderTime'
        | 'goalWeightKg'
        | 'waistCm'
        | 'isPro'
        | 'startPage'
      >
    >
  ) => void;
  onResetAll: () => Promise<void>;
  onDataRestored: () => Promise<void>;
  onStorageError: () => void;
}

const START_PAGES: { id: StartPage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'workout', label: 'Workout' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'profile', label: 'Profile' },
];
const REST_OPTIONS = [30, 45, 60, 90, 120, 180];
const GOALS: Goal[] = ['shape', 'fat_loss', 'muscle_gain', 'strength', 'general'];
const TONES: Tone[] = ['clean', 'spicy', 'hype', 'off'];
const WEIGHT_UNITS: WeightUnit[] = ['kg', 'lbs'];

const fieldClass =
  'mt-1.5 min-h-12 w-full rounded-2xl border border-line bg-bg px-4 text-sm text-ink focus:border-accent focus:outline-none';

const MenuRow: React.FC<{
  Icon: React.FC<{ className?: string }>;
  label: string;
  sub?: string;
  onClick: () => void;
}> = ({ Icon, label, sub, onClick }) => (
  <Row onClick={onClick}>
    <Icon className="h-5 w-5 shrink-0 text-accent" />
    <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{label}</span>
    {sub && <span className="shrink-0 font-mono text-xs text-muted">{sub}</span>}
    <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
  </Row>
);

const SettingsGroup: React.FC<{
  Icon: typeof SettingsIcon;
  label: string;
  hint?: string;
  children: React.ReactNode;
}> = ({ Icon, label, hint, children }) => (
  <details className="group">
    <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
      <Icon className="h-5 w-5 shrink-0 text-accent" />
      <span className="flex-1">{label}</span>
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
      <ChevronRight className="h-4 w-4 text-muted group-open:rotate-90" />
    </summary>
    <div className="divide-y divide-line [&>section]:rounded-none [&>section]:border-x-0 [&>section]:border-t-0 [&>section:first-child]:pt-0 [&>section]:bg-transparent! [&>section]:px-0 [&>section:last-child]:border-b-0">
      {children}
    </div>
  </details>
);

export type ProfileView = 'overview' | 'settings';
let lastProfileView: ProfileView = 'overview';

/** Lets a Home shortcut open Profile on Overview or Settings. */
export function setProfileView(v: ProfileView): void {
  lastProfileView = v;
}

export const Profile: React.FC<ProfileProps> = ({
  settings,
  levelInfo,
  achievements,
  sessions,
  onUpdateStartDate,
  onUpdateRestSeconds,
  onUpdateProfile,
  onResetAll,
  onDataRestored,
  onStorageError,
}) => {
  const [pendingImport, setPendingImport] = useState<BackupPayload | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [gymOpen, setGymOpen] = useState(false);
  const program = settings.program;
  const neededDays = program ? program.days.length : null;
  const [pickDays, setPickDays] = useState<number[]>(
    () =>
      settings.trainWeekdays ??
      (program
        ? program.schedule.flatMap((d, i) => (d === null ? [] : [i]))
        : defaultWeekdays(settings.trainingDays))
  );
  const changeTrainDays = (next: number[]) => {
    setPickDays(next);
    // Saved as soon as the number of days fits the program
    if (next.length >= 2 && (neededDays === null || next.length === neededDays)) {
      onUpdateProfile({
        trainWeekdays: next,
        trainingDays: next.length,
        ...(program ? { program: rescheduleProgram(program, next) } : {}),
      });
    }
  };
  const [achOpen, setAchOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [view, setViewState] = useState<ProfileView>(lastProfileView);
  React.useLayoutEffect(() => { window.scrollTo(0, 0); }, [view]);
  const setView = (v: ProfileView) => {
    lastProfileView = v;
    setViewState(v);
    setAppearanceOpen(false);
    setLegalOpen(false);
  };
  const doneSessions = useMemo(() => sessions.filter((x) => x.status === 'completed'), [sessions]);
  const streak = useMemo(() => computeStreak({
    startDate: settings.startDate, sessions, sickDays: settings.sickDays, template: PLAN.week_template,
  }), [sessions, settings.sickDays, settings.startDate]);
  const [today] = useState(() => new Date());
  const trained = useMemo(() => new Set(doneSessions.map(session => session.date)), [doneSessions]);
  const days = Array.from({ length: 14 }, (_, i) => {
    const day = new Date(today);
    day.setDate(day.getDate() - 13 + i);
    return getLocalDateISO(day);
  });
  const activeTime = useMemo(() => {
    const mins = doneSessions.reduce(
      (n, x) => n + (x.finishedAt ? Math.max(0, Math.round((x.finishedAt - x.startedAt) / 60000)) : 0),
      0,
    );
    return mins >= 60 ? `${Math.floor(mins / 60)}h` : `${mins}m`;
  }, [doneSessions]);
  const [name, setName] = useState(settings.displayName);
  const [age, setAge] = useState(settings.ageYears?.toString() ?? '');
  const [height, setHeight] = useState(settings.heightCm?.toString() ?? '');
  const [weight, setWeight] = useState(settings.weightKg?.toString() ?? '');
  const [previewSeed, setPreviewSeed] = useState(0);

  const previewMessage = useMemo(() => {
    const kinds: MessageKind[] = ['restMotivation', 'exerciseDone', 'workoutDone'];
    const kind = kinds[previewSeed % kinds.length];
    return pickMessage(kind, settings.tone, {
      name: settings.displayName,
      exercise: 'Bench Press',
      session: 'Push A',
    });
  }, [settings.tone, settings.displayName, previewSeed]);

  // Save a field when it loses focus; invalid input snaps back to the saved value.
  const commitName = () => {
    const cleaned = cleanName(name);
    if (!cleaned) return setName(settings.displayName);
    setName(cleaned);
    onUpdateProfile({ displayName: cleaned });
  };
  const commitNumber = (
    raw: string,
    limits: readonly [number, number],
    key: 'ageYears' | 'heightCm' | 'weightKg',
    saved: number | null,
    setter: (v: string) => void
  ) => {
    const value = parseBounded(raw, limits);
    if (value === null) return setter(saved?.toString() ?? '');
    setter(String(value));
    onUpdateProfile({ [key]: value });
  };

  const handleExport = async () => {
    try {
      const payload = await storage.exportAll();
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lvlup-backup-${getLocalDateISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      onUpdateProfile({ lastBackupAt: Date.now() });
    } catch {
      onStorageError();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        ((parsed as BackupPayload).version !== 1 &&
          (parsed as BackupPayload).version !== 2) ||
        !Array.isArray((parsed as BackupPayload).sessions)
      ) {
        setStatusMessage(t('progress.importInvalid'));
        return;
      }
      setStatusMessage(null);
      setPendingImport(parsed as BackupPayload);
    } catch {
      setStatusMessage(t('progress.importInvalid'));
    }
  };

  const confirmImport = async () => {
    if (!pendingImport) return;
    try {
      await storage.importAll(pendingImport);
      setPendingImport(null);
      setStatusMessage(t('progress.importSuccess'));
      await onDataRestored();
    } catch {
      setPendingImport(null);
      setStatusMessage(t('progress.importInvalid'));
    }
  };

  return (
    <div className={(view === 'overview' || (!appearanceOpen && !legalOpen)) ? 'tab-page px-4' : 'space-y-5 px-4 pt-6 tab-page'}>
      {view === 'overview' && (
        <div className="anim-page">
          <h1 className="title flex min-h-16 items-center">{t('profile.title')}</h1>
          <header className="pt-1 pb-4">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-signal font-display text-3xl font-bold text-signal-ink"
              >
                {(Array.from(settings.displayName.trim())[0] ?? 'A').toUpperCase()}
                <span className="avatar-stripes" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-display text-3xl font-bold">{settings.displayName.trim() || t('profile.title')}</h2>
                <p className="mt-1 text-sm font-semibold text-accent">Level {levelInfo.level} · {levelInfo.title}</p>
              </div>
              <button type="button" aria-label="Edit profile" className="grid size-11 shrink-0 place-items-center" onClick={() => setView('settings')}>
                <SquarePen size={20} />
              </button>
            </div>
            <div className="mt-4 flex justify-between gap-2 text-xs font-medium">
              <span>{levelInfo.totalXP.toLocaleString()} XP</span>
              <span className="text-right text-muted">
                {levelInfo.level < 200
                  ? `${(levelInfo.xpForNextLevel - levelInfo.xpIntoLevel).toLocaleString()} XP to level ${levelInfo.level + 1}`
                  : 'Maximum level'}
              </span>
            </div>
            <div
              className="segments mt-2 h-3.5"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={levelInfo.xpForNextLevel}
              aria-valuenow={Math.min(levelInfo.xpForNextLevel, levelInfo.xpIntoLevel)}
              aria-label="Progress to next level"
            >
              <span style={{ width: `${Math.round(levelInfo.progress * 100)}%` }} />
            </div>
          </header>

          <section className="grid grid-cols-3 divide-x divide-line border-y border-line py-3">
            {[
              { label: 'Workouts', value: String(doneSessions.length) },
              { label: 'Active time', value: activeTime },
              { label: 'Streak', value: String(streak.current) },
            ].map((x) => (
              <div key={x.label} className="px-2 text-center">
                <p className="num-lg truncate">{x.value}</p>
                <p className="caption mt-1">{x.label}</p>
              </div>
            ))}
          </section>

          <details className="group pb-3">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between">
              <span className="font-bold">Training days</span>
              <span className="flex items-center gap-1 text-sm font-semibold text-accent">History <ChevronRight size={16} className="group-open:rotate-90" /></span>
            </summary>
            <HistoryCalendar sessions={doneSessions} sickDays={settings.sickDays} />
          </details>
          <div className="-mt-2 mb-4">
            <div className="flex gap-1" role="img" aria-label={days.filter(day => trained.has(day)).length + ' training days in the last 14 days'}>
              {days.map(day => <span key={day} title={day} className={`h-5 flex-1 rounded-sm ${trained.has(day) ? 'bg-signal' : 'bg-elevated'}`} />)}
            </div>
            <div className="mt-1 flex justify-between text-xs text-muted"><span>Last 14 days</span><span>Today</span></div>
          </div>

          <section className="divide-y divide-line border-y border-line [&>button]:px-0" aria-label="Profile menu">
            <MenuRow
              Icon={Trophy}
              label="My achievements"
              sub={`${achievements.length}/${ACHIEVEMENTS.length}`}
              onClick={() => setAchOpen(true)}
            />
            <MenuRow
              Icon={Palette}
              label="Appearance"
              sub={(() => {
                const th = getTheme();
                return `${th.mode === 'dark' ? 'Dark' : 'Light'} · ${themeInfo(th.theme).label}`;
              })()}
              onClick={() => {
                setView('settings');
                setAppearanceOpen(true);
              }}
            />
            <MenuRow Icon={SettingsIcon} label="Settings" onClick={() => setView('settings')} />
            <MenuRow
              Icon={ShieldCheck}
              label="Privacy, terms and health"
              onClick={() => {
                setView('settings');
                setLegalOpen(true);
              }}
            />
          </section>

          {achOpen && <AchievementsSheet unlocked={achievements} onClose={() => setAchOpen(false)} />}
        </div>
      )}

      {view === 'settings' && !appearanceOpen && !legalOpen && (
        <header className="flex min-h-16 items-center gap-2">
          <button
            type="button"
            aria-label="Back to Profile"
            onClick={() => setView('overview')}
            className="-ml-3 flex h-11 w-11 items-center justify-center"
          >
            <ArrowLeft size={22} />
          </button>
          <h1 className="title">Settings</h1>
        </header>
      )}

      {view === 'settings' && appearanceOpen && (
        <div className="anim-page space-y-4">
          <button
            type="button"
            onClick={() => setView('overview')}
            className="flex min-h-11 items-center gap-2 text-sm font-bold text-muted"
          >
            <ArrowLeft className="h-5 w-5" />
            Profile
          </button>
          <ThemeCard isPro={settings.isPro} />
        </div>
      )}

      {view === 'settings' && legalOpen && (
        <div className="anim-page space-y-4">
          <button
            type="button"
            onClick={() => setView('overview')}
            className="flex min-h-11 items-center gap-2 text-sm font-bold text-muted"
          >
            <ArrowLeft className="h-5 w-5" />
            Profile
          </button>
          <h2 className="text-xl font-black">Privacy, terms and health</h2>
          <LegalPage />
        </div>
      )}

      {view === 'settings' && !appearanceOpen && !legalOpen && (
        <div className="anim-page divide-y divide-line border-y border-line [&>button]:px-0">
          <MenuRow
            Icon={Palette}
            label="Appearance"
            sub={(() => {
              const th = getTheme();
              return `${th.mode === 'dark' ? 'Dark' : 'Light'} · ${themeInfo(th.theme).label}`;
            })()}
            onClick={() => setAppearanceOpen(true)}
          />
          <SettingsGroup Icon={Smartphone} label="Startup and app icon">
            <section className="space-y-4 pb-4">
              <div>
                <p className="flex items-center gap-2 text-sm font-bold">
                  Open the app on {!settings.isPro && <ProBadge />}
                </p>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {START_PAGES.map((p) => {
                    const on = (settings.isPro ? settings.startPage : 'home') === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => (settings.isPro ? onUpdateProfile({ startPage: p.id }) : openPaywall('Startup page'))}
                        className={`min-h-11 rounded-xl border text-xs font-semibold ${
                          on ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-bg text-ink active:bg-elevated'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-sm font-bold">
                  App icon <ProBadge />
                </p>
                <span className="text-xs font-semibold text-muted">Soon</span>
              </div>
            </section>
          </SettingsGroup>
          <SettingsGroup Icon={Dumbbell} label="Workout" hint={`${settings.weightUnit} · ${settings.restSeconds}s rest`}>
            <section className="py-4 space-y-3">
              <p className="text-sm font-bold">{t('profile.unitTitle')}</p>
              <div className="grid grid-cols-2 gap-2">
                {WEIGHT_UNITS.map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => onUpdateProfile({ weightUnit: unit })}
                    className={`min-h-11 rounded-xl border text-sm font-semibold uppercase ${settings.weightUnit === unit
                      ? 'border-accent bg-accent text-accent-ink'
                      : 'border-line bg-bg text-ink active:bg-elevated'
                      }`}
                  >
                    {unit}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted">{t('profile.unitHint')}</p>
              <p className="pt-1 text-sm font-bold">{t('progress.restTimerTitle')}</p>
              <div className="grid grid-cols-3 gap-2">
                {REST_OPTIONS.map((sec) => {
                  const active = settings.restSeconds === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => onUpdateRestSeconds(sec)}
                      className={`min-h-11 rounded-xl border text-sm font-semibold ${active
                        ? 'border-accent bg-accent text-accent-ink'
                        : 'border-line bg-bg text-ink active:bg-elevated'
                        }`}
                    >
                      {t('progress.secondsOption', { sec })}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted">{t('profile.restHint')}</p>
            </section>

            <section className="py-4 space-y-3">
              <SectionTitle>Hype messages</SectionTitle>
              <p className="text-xs text-muted">{t('profile.toneHint')}</p>
              <div className="grid grid-cols-2 gap-2">
                {TONES.map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => onUpdateProfile({ tone })}
                    className={`min-h-11 rounded-xl border text-sm font-semibold ${settings.tone === tone
                      ? 'border-accent bg-accent text-accent-ink'
                      : 'border-line bg-bg text-ink active:bg-elevated'
                      }`}
                  >
                    {tone === 'hype'
                      ? 'Hype'
                      : t(`profile.tone${tone.charAt(0).toUpperCase()}${tone.slice(1)}`)}
                  </button>
                ))}
              </div>
              {settings.tone === 'spicy' && (
                <p className="text-xs text-muted">{t('profile.toneSpicyNote')}</p>
              )}
              <div className="border-t border-line pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold tracking-wider text-muted uppercase">
                    {t('profile.tonePreviewLabel')}
                  </span>
                  {settings.tone !== 'off' && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPreviewSeed((n) => n + 1)}
                        className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-accent active:bg-elevated"
                      >
                        <RefreshCw className="h-3 w-3" />
                        {t('profile.tonePreviewRefresh')}
                      </button>
                      <SpeakButton clips={[messageClip(previewMessage)]} />
                    </div>
                  )}
                </div>
                {previewMessage ? (
                  <SpokenText
                    text={previewMessage}
                    autoPlay={previewSeed > 0}
                    force
                    className="mt-1.5 text-sm leading-relaxed font-bold text-accent"
                  />
                ) : (
                  <p className="mt-1.5 text-sm leading-relaxed font-bold text-muted">
                    {t('profile.toneOffPreview')}
                  </p>
                )}
              </div>
            </section>

            {settings.program && (
              <section className="py-4 space-y-3">
                <SectionTitle>{t('profile.programTitle')}</SectionTitle>
                <label className="block">
                  <span className="text-sm font-bold">{t('profile.startDate')}</span>
                  <input
                    type="date"
                    value={settings.startDate}
                    onChange={(e) => {
                      if (e.target.value) onUpdateStartDate(e.target.value);
                    }}
                    className="mt-2 min-h-12 w-full rounded-xl border border-line bg-bg px-4 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                  <span className="mt-1.5 block text-xs text-muted">
                    {t('profile.startDateHint')}
                  </span>
                </label>
              </section>
            )}
          </SettingsGroup>
          <SettingsGroup Icon={Bell} label="Reminders and gym">
            <ReminderCard settings={settings} onUpdate={onUpdateProfile} />

            <section className="py-4 space-y-3">
              <SectionTitle>My gym</SectionTitle>
              <p className="text-sm leading-snug text-muted">
                {EXERCISES.length - settings.unavailableExercises.length} of {EXERCISES.length}{' '}
                exercises available. Switch off machines your gym does not have.
              </p>
              <Button variant="secondary" full onClick={() => setGymOpen(true)}>
                Choose what my gym has
              </Button>
            </section>
          </SettingsGroup>
          <SettingsGroup Icon={UserRound} label="Personal details">
            <section className="py-4 space-y-4">
              <label className="block">
                <span className="text-sm font-bold">{t('profile.name')}</span>
                <input
                  type="text"
                  value={name}
                  maxLength={30}
                  autoComplete="given-name"
                  onChange={(e) => setName(e.target.value)}
                  onBlur={commitName}
                  className={fieldClass}
                />
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                <label className="block">
                  <span className="text-xs font-bold">{t('profile.age')}</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    onBlur={() =>
                      commitNumber(age, LIMITS.age, 'ageYears', settings.ageYears, setAge)
                    }
                    className={fieldClass}
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-bold">{t('profile.height')}</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    onBlur={() =>
                      commitNumber(height, LIMITS.height, 'heightCm', settings.heightCm, setHeight)
                    }
                    className={fieldClass}
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-bold">{t('profile.weight')}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    onBlur={() =>
                      commitNumber(weight, LIMITS.weight, 'weightKg', settings.weightKg, setWeight)
                    }
                    className={fieldClass}
                  />
                </label>
              </div>
              <div>
                <span className="text-sm font-bold">{t('profile.goal')}</span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {GOALS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => onUpdateProfile({ goal: g })}
                      className={`min-h-11 rounded-xl border px-2 text-xs font-semibold ${g === 'general' ? 'col-span-2' : ''} ${settings.goal === g
                        ? 'border-accent bg-accent text-accent-ink'
                        : 'border-line bg-bg text-ink active:bg-elevated'
                        }`}
                    >
                      {goalLabel(g, settings.sex)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="text-sm font-bold">I am</span>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(['female', 'male', 'other'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => onUpdateProfile({ sex: v })}
                      className={`min-h-11 rounded-xl border px-2 text-xs font-semibold ${settings.sex === v
                        ? 'border-accent bg-accent text-accent-ink'
                        : 'border-line bg-bg text-ink active:bg-elevated'
                        }`}
                    >
                      {v === 'female' ? 'Woman' : v === 'male' ? 'Man' : 'Other'}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="text-sm font-bold">Experience</span>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(['beginner', 'intermediate', 'advanced'] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => onUpdateProfile({ experience: v })}
                      className={`min-h-11 rounded-xl border px-2 text-xs font-semibold capitalize ${settings.experience === v
                        ? 'border-accent bg-accent text-accent-ink'
                        : 'border-line bg-bg text-ink active:bg-elevated'
                        }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="text-sm font-bold">Training and rest days</span>
                <div className="mt-2">
                  <WeekdayPicker selected={pickDays} onChange={changeTrainDays} />
                </div>
                {neededDays !== null && pickDays.length !== neededDays && (
                  <p className="mt-2 text-xs font-semibold text-accent">
                    Your program has {neededDays} workouts. Pick exactly {neededDays} days ({pickDays.length} picked).
                  </p>
                )}
                <p className="mt-2 text-xs leading-snug text-muted">
                  Tap a day to switch it between training and rest. To change how many workouts you have, open Workout, Build your plan.
                </p>
              </div>
            </section>
          </SettingsGroup>
          <SettingsGroup Icon={Database} label="Data and backup">
            <ClipStorageCard />

            <section className="py-4 space-y-3">
              <div>
                <SectionTitle>{t('progress.backupTitle')}</SectionTitle>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  {t('progress.backupDescription')}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Button onClick={handleExport}>
                  <Download className="h-4 w-4" />
                  {t('progress.exportBtn')}
                </Button>
                <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="h-4 w-4 text-accent" />
                  {t('progress.importBtn')}
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
              {statusMessage && (
                <p className="text-xs font-semibold text-accent">{statusMessage}</p>
              )}
            </section>

            <section className="py-4 space-y-3">
              <SectionTitle>{t('profile.resetTitle')}</SectionTitle>
              <p className="text-xs leading-relaxed text-muted">
                {t('profile.resetDescription')}
              </p>
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-12 w-full rounded-xl border border-danger/40 bg-danger/10 text-sm font-semibold text-danger"
              >
                {t('profile.resetButton')}
              </button>
            </section>
          </SettingsGroup>
          <div className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold">ATROVA Pro</p>
              <p className="mt-0.5 text-xs text-muted">
                {settings.isPro ? (PRO_PREVIEW ? 'Preview on · No billing' : 'Active') : 'Themes, fonts and startup page'}
              </p>
            </div>
            {settings.isPro ? (
              PRO_PREVIEW && (
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ isPro: false })}
                  className="bg-surface min-h-11 shrink-0 rounded-xl px-4 text-sm font-bold"
                >
                  Turn off
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => openPaywall()}
                className="min-h-11 shrink-0 rounded-xl bg-accent px-4 text-sm font-bold text-accent-ink"
              >
                Get Pro
              </button>
            )}
          </div>
          <MenuRow Icon={ShieldCheck} label="Privacy, terms and health" onClick={() => setLegalOpen(true)} />
          <SettingsGroup Icon={Info} label="About">
            <section className="py-4 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">{t('profile.version')}</span>
                <span className="font-bold">{t('profile.versionValue')}</span>
              </div>
              <p className="text-xs leading-relaxed text-muted">{t('profile.credit')}</p>
            </section>
          </SettingsGroup>
        </div>
      )}

      <MyGymSheet
        open={gymOpen}
        unavailable={settings.unavailableExercises}
        onChange={(list) => onUpdateProfile({ unavailableExercises: list })}
        onClose={() => setGymOpen(false)}
      />

      {confirmReset && (
        <div
          className="anim-fade fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-xs"
          onClick={() => setConfirmReset(false)}
        >
          <div
            className="anim-pop w-full max-w-[350px] rounded-3xl border border-line bg-surface p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-black">{t('profile.resetConfirmTitle')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {t('profile.resetConfirmBody')}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Button variant="secondary" onClick={() => setConfirmReset(false)}>
                {t('player.cancel')}
              </Button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmReset(false);
                  await onResetAll();
                }}
                className="min-h-12 rounded-2xl bg-danger text-sm font-extrabold text-white"
              >
                {t('profile.resetConfirmBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingImport && (
        <div
          className="anim-fade fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-5 backdrop-blur-xs"
          onClick={() => setPendingImport(null)}
        >
          <div
            className="anim-pop w-full max-w-[350px] rounded-3xl border border-line bg-surface p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-black">{t('progress.importBtn')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {t('progress.importConfirm', { count: pendingImport.sessions.length })}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Button variant="secondary" onClick={() => setPendingImport(null)}>
                {t('player.cancel')}
              </Button>
              <Button onClick={confirmImport}>{t('progress.importBtn')}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
