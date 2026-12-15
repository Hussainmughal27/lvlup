import React, { useState } from 'react';
import { Check, CheckCircle2, ChevronRight, HeartPulse, Moon } from 'lucide-react';
import { WorkoutPickerSheet } from '../components/WorkoutPickerSheet';
import { Button } from '../components/ui/Button';
import { PillButton } from '../components/ui/PillButton';
import { BrandHeader } from '../components/BrandHeader';
import { BackupReminder } from '../components/BackupReminder';
import { SickSheet } from '../components/SickSheet';
import { StreakSheet, DayState } from '../components/StreakSheet';
import { Flame } from '../components/Flame';
import { sessionName } from '../utils/sessionName';
import { LineChart } from '../components/charts/LineChart';
import { weeklyVolume } from '../utils/analytics';
import { LevelCard } from '../components/LevelCard';
import { LevelInfo } from '../utils/level';
import { Card, SectionTitle } from '../components/ui/Card';
import {
  BarbellIcon,
  CalendarIcon,
  ChartIcon,
  FoodIcon,
  GymIcon,
  AtrovaMark,
  RoutinesIcon,
} from '../components/ui/Icons';
import { assetUrl } from '../utils/assetUrl';
import { navigate } from '../router';
import { setProfileView } from './Profile';
import { setTrainSegment, Segment } from './Train';
import { dailyTargets, dayTotals } from '../utils/nutrition';
import { getLocalDateISO } from '../storage';
import { downloadBackup } from '../utils/backup';
import { computeStreak, flameTier } from '../utils/streak';
import { t } from '../i18n';
import { UserSettings, WorkoutSession } from '../types/fitness';
import {
  computeSessionVolumeKg,
  countDoneSets,
  estimateSessionMinutes,
  formatDurationMinutes,
  formatShortDate,
  formatVolume,
  getProgramProgress,
  getSessionPlan,
  isDeloadWeek,
  getTodayWeekdayKey,
  getWeekDates,
  PLAN,
  sessionLabel,
  toDisplayWeight,
} from '../utils/planHelpers';

interface HomeProps {
  settings: UserSettings;
  sessions: WorkoutSession[];
  levelInfo: LevelInfo;
  inProgressSession?: WorkoutSession;
  onStartWorkout: (sessionKey?: string) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

function greetingKey(hour: number): string {
  if (hour < 12) return 'home.greetingMorning';
  if (hour < 17) return 'home.greetingAfternoon';
  return 'home.greetingEvening';
}

// Over the photo the card is always dark, so it uses the dark colours even in the light theme.
const PHOTO_TOKENS = {
  color: '#f5f5f3',
  '--color-ink': '#f5f5f3',
  '--color-muted': '#c4c4cc',
  '--color-bg': '#0a0a0b',
  '--color-surface': '#131316',
  '--color-elevated': '#1b1b20',
  '--color-line': '#3a3a43',
  '--color-accent': '#c6ff3d',
  '--color-accent-ink': '#0a0a0b',
} as React.CSSProperties;

/** The big card at the top of Home: the photo, with today's workout on a frosted panel. */
const Hero: React.FC<{ children: React.ReactNode; photo?: string; focus?: string }> = ({ children, photo, focus = '70% 30%' }) => (
  <section className="glass-photo flex min-h-[380px] flex-col justify-end">
    {photo ? (
      <>
        <img
          src={photo}
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: focus }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
      </>
    ) : (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(80% 60% at 70% 20%, color-mix(in srgb, var(--color-accent) 30%, transparent), transparent 70%)' }}
        />
        <AtrovaMark className="pointer-events-none absolute top-8 left-1/2 h-40 w-44 -translate-x-1/2 text-white/10" />
      </>
    )}
    <div className="glass-photo__panel relative z-10 m-2.5 space-y-4 rounded-2xl p-4" style={PHOTO_TOKENS}>
      {children}
    </div>
  </section>
);

const Shortcut: React.FC<{
  label: string;
  sub?: string;
  Icon: React.FC<{ className?: string }>;
  onClick: () => void;
}> = ({ label, sub, Icon, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex min-h-14 w-full items-center gap-3 px-4 text-left transition-colors active:bg-elevated"
  >
    <Icon className="h-5 w-5 shrink-0 text-muted" />
    <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{label}</span>
    {sub && <span className="shrink-0 font-mono text-xs text-muted">{sub}</span>}
    <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
  </button>
);

export const Home: React.FC<HomeProps> = ({
  settings,
  sessions,
  levelInfo,
  inProgressSession,
  onStartWorkout,
  onUpdateSettings,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [sickOpen, setSickOpen] = useState(false);
  const [streakOpen, setStreakOpen] = useState(false);
  const [dismissedSick, setDismissedSick] = useState<string | null>(() => {
    try {
      return localStorage.getItem('lvlup_sick_prompt_dismissed');
    } catch {
      return null;
    }
  });

  const streakToday = getLocalDateISO();
  const streak = computeStreak({
    startDate: settings.startDate,
    sessions,
    sickDays: settings.sickDays,
    template: PLAN.week_template,
  });
  let sickInRow = 1; // today plus the sick days right before it
  for (let i = 1; i <= 30; i += 1) {
    const day = new Date();
    day.setDate(day.getDate() - i);
    if (!settings.sickDays.includes(getLocalDateISO(day))) break;
    sickInRow += 1;
  }
  const markSick = () => {
    onUpdateSettings({ sickDays: [...settings.sickDays, streakToday] });
    setSickOpen(false);
  };
  const undoSick = () =>
    onUpdateSettings({ sickDays: settings.sickDays.filter((d) => d !== streakToday) });
  const backupNow = async () => {
    await downloadBackup();
    onUpdateSettings({ lastBackupAt: Date.now() });
  };

  const now = new Date();
  const { weekNumber, isPreStart } = getProgramProgress(
    settings.startDate,
    now
  );
  const deload = isDeloadWeek(weekNumber);
  const todaySessionKey = PLAN.week_template[getTodayWeekdayKey(now)];
  const isRestDay = todaySessionKey === 'rest';
  const planned = isRestDay ? [] : getSessionPlan(todaySessionKey, weekNumber);
  const totalSets = planned.reduce((acc, item) => acc + item.sets, 0);
  const minutes = isRestDay
    ? 0
    : estimateSessionMinutes(todaySessionKey, settings.restSeconds, weekNumber);

  const week = getWeekDates(now);
  const todayISO = week.find((d) => d.date.toDateString() === now.toDateString())?.iso;
  const completed = sessions.filter((s) => s.status === 'completed');
  const doneDates = new Set(completed.map((s) => s.date));

  // Yesterday was a training day with no workout: offer to count it as a sick day
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayISO = getLocalDateISO(yesterday);
  const missedYesterday =
    !isPreStart &&
    PLAN.week_template[getTodayWeekdayKey(yesterday)] !== 'rest' &&
    yesterdayISO >= settings.startDate &&
    !doneDates.has(yesterdayISO) &&
    !settings.sickDays.includes(yesterdayISO);
  const showSickPrompt = missedYesterday && dismissedSick !== yesterdayISO;
  const dismissSickPrompt = () => {
    setDismissedSick(yesterdayISO);
    try {
      localStorage.setItem('lvlup_sick_prompt_dismissed', yesterdayISO);
    } catch {
      /* the card just shows again next time */
    }
  };
  const markYesterdaySick = () => {
    onUpdateSettings({ sickDays: [...settings.sickDays, yesterdayISO] });
    dismissSickPrompt();
  };
  const streakLit = streak.current > 0 && streak.status !== 'broken';
  const streakWeek: { key: string; label: string; state: DayState }[] = week.map((d) => ({
    key: d.key,
    label: t(`days.${d.key}`),
    state: doneDates.has(d.iso)
      ? 'done'
      : settings.sickDays.includes(d.iso)
        ? 'sick'
        : PLAN.week_template[d.key] === 'rest'
          ? 'rest'
          : d.iso === todayISO
            ? 'today'
            : d.iso < (todayISO ?? '')
              ? 'missed'
              : 'upcoming',
  }));
  const weekISO = new Set(week.map((d) => d.iso));
  const doneThisWeek = completed.filter((s) => weekISO.has(s.date));
  const plannedThisWeek = week.filter(
    (d) => PLAN.week_template[d.key] !== 'rest'
  ).length;
  const weekSets = doneThisWeek.reduce((a, s) => a + countDoneSets(s).done, 0);
  const weekVolumeKg = doneThisWeek.reduce(
    (a, s) => a + computeSessionVolumeKg(s),
    0
  );
  const weekVolume = Math.round(toDisplayWeight(weekVolumeKg, settings.weightUnit));

  const completedToday = completed.find((s) => s.date === todayISO);
  const inProgressCounts = inProgressSession
    ? countDoneSets(inProgressSession)
    : null;
  const progressPct = inProgressCounts
    ? Math.round((inProgressCounts.done / Math.max(1, inProgressCounts.total)) * 100)
    : 0;

  // The photo hero is a man training. Everyone else gets the Atrova artwork until there is imagery for them.
  const heroPhoto =
    settings.sex === 'male'
      ? assetUrl('images/hero-row.webp')
      : settings.sex === 'female'
        ? assetUrl('images/hero-squat.webp')
        : undefined;
  const heroFocus = settings.sex === 'female' ? '78% 35%' : '70% 30%';
  const targets = dailyTargets(settings);
  const eatenToday = dayTotals(settings.mealLog[getLocalDateISO(now)] ?? []).kcal;
  const go = (segment: Segment) => {
    setTrainSegment(segment);
    navigate('/explore');
  };

  return (
    <div className="space-y-4 px-4 pt-4 pb-28">
      {/* Brand: Discover and Music (coming soon) on the left, big ATROVA on the right */}
      <BrandHeader />

      {/* Greeting, program week and the streak */}
      <header className="flex items-center justify-between gap-3 pt-1">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold">
            {settings.displayName.trim()
              ? t(`${greetingKey(now.getHours())}Named`, {
                  name: settings.displayName.trim(),
                })
              : t(greetingKey(now.getHours()))}
          </h1>
          <p className="mt-0.5 text-sm font-semibold text-muted">
            {isPreStart
              ? t('home.preStart', { date: formatShortDate(settings.startDate) })
              : `Week ${weekNumber} of 24${deload ? ' · Easy week' : ''}`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setStreakOpen(true)}
          aria-label={`Streak: ${streak.current} days`}
          className="btn-glass flex shrink-0 items-center gap-1.5 rounded-full py-1.5 pr-4 pl-2.5"
        >
          <Flame tier={flameTier(streak.current, streakLit)} className="h-9 w-8" />
          <span className="font-mono text-2xl leading-none font-extrabold">{streak.current}</span>
        </button>
      </header>

      {showSickPrompt && !inProgressSession && (
        <Card className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-elevated text-ink">
            <HeartPulse className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <p className="text-sm font-bold">You missed yesterday's workout</p>
              <p className="text-xs text-muted">Were you sick?</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={markYesterdaySick} className="min-h-11 px-3">
                Yes, I was sick
              </Button>
              <Button variant="secondary" onClick={dismissSickPrompt} className="min-h-11 px-3">
                No
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Today hero */}
      {inProgressSession && inProgressCounts ? (
        <Hero photo={heroPhoto} focus={heroFocus}>
          <div>
            <SectionTitle>{t('home.todayLabel')}</SectionTitle>
            <h2 className="title mt-1">
              {sessionName(inProgressSession)}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {t('home.setsProgress', {
                done: inProgressCounts.done,
                total: inProgressCounts.total,
              })}
            </p>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-bg">
            <div
              className="h-full rounded-full bg-accent transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <PillButton onClick={() => onStartWorkout()}>Resume workout</PillButton>
        </Hero>
      ) : isRestDay && !completedToday ? (
        <Hero photo={heroPhoto} focus={heroFocus}>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-elevated text-ink">
              <Moon className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-black">{t('home.restTitle')}</h2>
              <p className="text-sm text-muted">{t('home.restBody')}</p>
            </div>
          </div>
          <Button variant="secondary" full onClick={() => setPickerOpen(true)}>
            {t('home.trainAnyway')}
          </Button>
        </Hero>
      ) : completedToday ? (
        <Hero photo={heroPhoto} focus={heroFocus}>
          <div className="anim-pop flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-accent" />
            <h2 className="text-lg font-black">{t('home.completeTitle')}</h2>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-bg p-2.5">
              <p className="text-[11px] text-muted">{t('home.statSets')}</p>
              <p className="mt-0.5 font-mono text-sm font-extrabold">
                {countDoneSets(completedToday).done}
              </p>
            </div>
            <div className="rounded-2xl bg-bg p-2.5">
              <p className="text-[11px] text-muted">{t('home.statVolume')}</p>
              <p className="mt-0.5 font-mono text-sm font-extrabold text-accent">
                {formatVolume(computeSessionVolumeKg(completedToday), settings.weightUnit)}
              </p>
            </div>
            <div className="rounded-2xl bg-bg p-2.5">
              <p className="text-[11px] text-muted">{t('summary.duration')}</p>
              <p className="mt-0.5 font-mono text-sm font-extrabold">
                {formatDurationMinutes(
                  completedToday.startedAt,
                  completedToday.finishedAt
                )}
              </p>
            </div>
          </div>
          <Button variant="secondary" full onClick={() => setPickerOpen(true)}>
            {t('home.startAnother')}
          </Button>
        </Hero>
      ) : (
        <Hero photo={heroPhoto} focus={heroFocus}>
          <div>
            <SectionTitle>{t('home.todayLabel')}</SectionTitle>
            <h2 className="title mt-1">
              {sessionLabel(todaySessionKey)}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {t('home.meta', {
                exercises: planned.length,
                sets: totalSets,
                minutes,
              })}
            </p>
            {deload && (
              <p className="caption mt-1 font-semibold">
                {t('home.deloadNote')}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <PillButton onClick={() => onStartWorkout()}>Start Today</PillButton>
            <Button variant="ghost" full onClick={() => setPickerOpen(true)}>
              {t('home.chooseAnother')}
            </Button>
          </div>
        </Hero>
      )}


      {/* Week strip */}
      <Card compact>
        <div className="grid grid-cols-7 gap-1">
          {week.map((d) => {
            const isRest = PLAN.week_template[d.key] === 'rest';
            const isDone = doneDates.has(d.iso);
            const isToday = d.iso === todayISO;
            return (
              <div key={d.key} className="flex flex-col items-center gap-1.5">
                <span
                  className={`text-[10px] font-bold ${
                    isToday ? 'text-accent' : 'text-muted'
                  }`}
                >
                  {t(`days.${d.key}`)}
                </span>
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-extrabold ${
                    isDone
                      ? 'bg-accent text-accent-ink'
                      : isToday
                        ? 'text-accent ring-2 ring-accent'
                        : isRest
                          ? 'bg-bg text-muted'
                          : 'bg-elevated text-ink'
                  }`}
                >
                  {isDone ? (
                    <Check className="h-4 w-4 stroke-[3]" />
                  ) : isRest ? (
                    <Moon className="h-3.5 w-3.5" />
                  ) : (
                    d.date.getDate()
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      <LevelCard info={levelInfo} />

      {/* This week */}
      <section className="space-y-2.5">
        <SectionTitle>{t('home.thisWeek')}</SectionTitle>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { v: <>{doneThisWeek.length}<span className="text-muted">/{plannedThisWeek}</span></>, l: t('home.statSessions') },
            { v: weekSets, l: t('home.statSets') },
            { v: weekVolume, l: `${t('home.statVolume')} (${settings.weightUnit})` },
          ].map((x, i) => (
            <div key={i} className="soft-glass anim-rise rounded-2xl border px-2 py-3.5 text-center">
              <p className="num-lg truncate">{x.v}</p>
              <p className="caption mt-1.5 truncate">{x.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Calories today: opens Nutrition */}
      <button
        type="button"
        onClick={() => navigate('/nutrition')}
        className="soft-glass w-full rounded-2xl border p-4 text-left"
      >
        <span className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-[15px] font-semibold">
            <FoodIcon className="h-5 w-5 text-accent" />
            Nutrition
          </span>
          <ChevronRight className="h-4 w-4 text-muted" />
        </span>
        <span className="mt-3 flex items-baseline justify-between">
          <span className="font-mono text-2xl leading-none font-extrabold">
            {eatenToday}
            <span className="text-sm font-semibold text-muted"> / {targets ? targets.kcal : '—'} kcal</span>
          </span>
          {!targets && <span className="text-xs font-semibold text-accent">Set up</span>}
        </span>
        <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-elevated">
          <span
            className="block h-full rounded-full bg-accent transition-[width] duration-700"
            style={{ width: `${targets ? Math.min(100, Math.round((eatenToday / targets.kcal) * 100)) : 0}%` }}
          />
        </span>
      </button>

      <Card className="space-y-2">
        <div className="flex items-center justify-between">
          <SectionTitle>Volume · 8 weeks</SectionTitle>
          <span className="font-mono text-xs font-bold text-muted">{weekVolume} {settings.weightUnit} this week</span>
        </div>
        <LineChart points={weeklyVolume(sessions, 8).map((w) => ({ label: w.label, value: w.kg }))} height={110} />
      </Card>

      <BackupReminder
        lastBackupAt={settings.lastBackupAt}
        completedCount={completed.length}
        onBackup={() => void backupNow()}
      />

      <section className="soft-glass divide-y divide-line overflow-hidden rounded-2xl border" aria-label="Shortcuts">
        <Shortcut label="Workout program" Icon={CalendarIcon} onClick={() => go('program')} />
        <Shortcut label="Routines" Icon={RoutinesIcon} onClick={() => go('explore')} />
        <Shortcut label="Exercises" Icon={BarbellIcon} onClick={() => go('exercises')} />
        <Shortcut
          label="Analytics"
          sub={`${completed.length} workouts`}
          Icon={ChartIcon}
          onClick={() => navigate('/analytics')}
        />
        <Shortcut
          label="My gym"
          Icon={GymIcon}
          onClick={() => {
            setProfileView('settings');
            navigate('/profile');
          }}
        />
      </section>

      <StreakSheet
        open={streakOpen}
        streak={streak}
        week={streakWeek}
        onSick={() => setSickOpen(true)}
        onUndoSick={undoSick}
        onClose={() => setStreakOpen(false)}
      />

      <SickSheet
        open={sickOpen}
        daysInRow={sickInRow}
        onConfirm={markSick}
        onClose={() => setSickOpen(false)}
      />

      <WorkoutPickerSheet
        open={pickerOpen}
        restSeconds={settings.restSeconds}
        week={weekNumber}
        onClose={() => setPickerOpen(false)}
        onPick={(key) => {
          setPickerOpen(false);
          onStartWorkout(key);
        }}
      />
    </div>
  );
};
