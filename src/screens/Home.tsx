import React, { useState } from 'react';
import { Award, CheckCircle2, ChevronRight, Dumbbell, Flame as FlameIcon, HeartPulse, Moon, Music2, Star } from 'lucide-react';
import { WorkoutPickerSheet } from '../components/WorkoutPickerSheet';
import { Button } from '../components/ui/Button';
import { PillButton } from '../components/ui/PillButton';
import { BrandHeader } from '../components/BrandHeader';
import { AchievementsSheet } from '../components/AchievementsSheet';
import { SickSheet } from '../components/SickSheet';
import { StreakSheet, DayState } from '../components/StreakSheet';
import { Flame } from '../components/Flame';
import { sessionName } from '../utils/sessionName';
import { LevelInfo } from '../utils/level';
import { SectionTitle } from '../components/ui/Card';
import { AtrovaMark } from '../components/ui/Icons';
import { assetUrl } from '../utils/assetUrl';
import { navigate } from '../router';
import { dayTotals } from '../utils/nutrition';
import { getLocalDateISO } from '../storage';
import { computeStreak, flameTier } from '../utils/streak';
import { t } from '../i18n';
import { weekTemplate } from '../utils/schedule';
import { ROUTINES, routineCover, routineIsFree } from '../utils/routines';
import { openPaywall } from '../utils/paywall';
import { ProBadge } from '../components/PaywallSheet';
import { AchievementState, UserSettings, WorkoutSession } from '../types/fitness';
import {
  computeSessionVolumeKg,
  countDoneSets,
  estimateSessionMinutes,
  formatDurationMinutes,
  formatVolume,
  getProgramProgress,
  getSessionPlan,
  isDeloadWeek,
  getTodayWeekdayKey,
  getWeekDates,
  PLAN,
  sessionLabel,
} from '../utils/planHelpers';

interface HomeProps {
  settings: UserSettings;
  sessions: WorkoutSession[];
  levelInfo: LevelInfo;
  achievements: AchievementState[];
  inProgressSession?: WorkoutSession;
  onStartWorkout: (sessionKey?: string) => void;
  onStartEmpty: () => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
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
} as React.CSSProperties;

/** The big card at the top of Home: the photo with today's workout over a dark fade. No glass here. */
const Hero: React.FC<{ children: React.ReactNode; photo?: string; focus?: string }> = ({ children, photo, focus = '70% 30%' }) => (
  <section className="glass-photo flex min-h-[350px] flex-col justify-end">
    {photo ? (
      <img
        src={photo}
        alt=""
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: focus }}
      />
    ) : (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(80% 60% at 70% 20%, color-mix(in srgb, var(--color-accent) 30%, transparent), transparent 70%)' }}
        />
        <AtrovaMark className="pointer-events-none absolute top-10 left-1/2 h-40 w-44 -translate-x-1/2 text-white/10" />
      </>
    )}
    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
    <div className="relative z-10 space-y-4 p-5" style={PHOTO_TOKENS}>
      {children}
    </div>
  </section>
);

/** One number in "Your stats": a small icon, the value, a caption. */
const StatTile: React.FC<{
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
  color: string;
  value: string;
  label: string;
  onClick: () => void;
}> = ({ Icon, color, value, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="soft-glass flex flex-col items-center rounded-2xl border px-2 py-4 text-center active:scale-[0.97]"
  >
    <Icon className="h-6 w-6" strokeWidth={2.2} {...{ style: { color } }} />
    <span className="num-lg mt-2.5 max-w-full truncate">{value}</span>
    <span className="caption mt-1">{label}</span>
  </button>
);

export const Home: React.FC<HomeProps> = ({
  settings,
  sessions,
  levelInfo,
  achievements,
  inProgressSession,
  onStartWorkout,
  onStartEmpty,
  onUpdateSettings,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [sickOpen, setSickOpen] = useState(false);
  const [streakOpen, setStreakOpen] = useState(false);
  const [achOpen, setAchOpen] = useState(false);
  const [dismissedSick, setDismissedSick] = useState<string | null>(() => {
    try {
      return localStorage.getItem('lvlup_sick_prompt_dismissed');
    } catch {
      return null;
    }
  });

  const streakToday = getLocalDateISO();
  const hasPlan = settings.program !== null;
  const template = weekTemplate(settings);
  const streak = computeStreak({
    startDate: settings.startDate,
    sessions,
    sickDays: settings.sickDays,
    template,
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
  const now = new Date();
  const { weekNumber, isPreStart } = getProgramProgress(
    settings.startDate,
    now
  );
  const deload = isDeloadWeek(weekNumber);
  const todaySessionKey = hasPlan ? PLAN.week_template[getTodayWeekdayKey(now)] : 'rest';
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
    completed.length > 0 &&
    template[getTodayWeekdayKey(yesterday)] !== 'rest' &&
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
        : template[d.key] === 'rest'
          ? 'rest'
          : d.iso === todayISO
            ? 'today'
            : d.iso < (todayISO ?? '')
              ? 'missed'
              : 'upcoming',
  }));
  const todayLabel = isPreStart ? t('home.todayLabel') : `${t('home.todayLabel')} · Week ${weekNumber}`;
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
  const eatenToday = dayTotals(settings.mealLog[getLocalDateISO(now)] ?? []).kcal;
  return (
    <div className="space-y-4 px-4 pt-4 pb-28">
      {/* Discover / Music, streak and level on top; ATROVA under them */}
      <BrandHeader
        right={
          <>
            <button
              type="button"
              onClick={() => setStreakOpen(true)}
              aria-label={`Streak: ${streak.current} days`}
              className="flex min-h-10 items-center gap-1"
            >
              <Flame tier={flameTier(streak.current, streakLit)} className="h-6 w-5" />
              <span className="font-mono text-[15px] font-extrabold">{streak.current}</span>
            </button>
            <button
              type="button"
              onClick={() => setAchOpen(true)}
              aria-label={`Level ${levelInfo.level}, achievements`}
              className="flex min-h-10 items-center gap-1.5"
            >
              <Award className="h-5 w-5 text-accent" strokeWidth={2.2} />
              <span className="font-mono text-[15px] font-extrabold">LVL {levelInfo.level}</span>
            </button>
          </>
        }
      />

      {showSickPrompt && !inProgressSession && (
        <div className="soft-glass flex items-center gap-3 rounded-2xl border px-4 py-3">
          <HeartPulse className="h-5 w-5 shrink-0 text-muted" />
          <p className="min-w-0 flex-1 text-sm font-semibold">Were you sick yesterday?</p>
          <button type="button" onClick={markYesterdaySick} className="min-h-10 px-2 text-sm font-bold text-accent">
            Yes
          </button>
          <button type="button" onClick={dismissSickPrompt} className="min-h-10 px-2 text-sm font-bold text-muted">
            No
          </button>
        </div>
      )}

      {/* Today hero */}
      {inProgressSession && inProgressCounts ? (
        <Hero photo={heroPhoto} focus={heroFocus}>
          <div>
            <SectionTitle>{todayLabel}</SectionTitle>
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
      ) : !hasPlan && !completedToday ? (
        <Hero photo={heroPhoto} focus={heroFocus}>
          <div>
            <SectionTitle>Today</SectionTitle>
            <h2 className="title mt-1">Ready to train?</h2>
          </div>
          <div className="space-y-2">
            <PillButton onClick={onStartEmpty}>Start workout</PillButton>
            <button
              type="button"
              onClick={() => navigate('/routines')}
              className="mx-auto block min-h-10 text-sm font-semibold text-white/70 underline-offset-4 active:text-white"
            >
              Pick a routine
            </button>
          </div>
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
            <SectionTitle>{todayLabel}</SectionTitle>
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
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="mx-auto block min-h-10 text-sm font-semibold text-white/70 underline-offset-4 active:text-white"
            >
              {t('home.chooseAnother')}
            </button>
          </div>
        </Hero>
      )}


      {/* Routines for you: the free ones, with their photos */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="heading">Routines for you</h2>
          <button
            type="button"
            onClick={() => navigate('/routines')}
            className="flex min-h-9 items-center gap-0.5 text-sm font-semibold text-accent"
          >
            See all
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
          {ROUTINES.filter((r) => routineIsFree(r.id)).map((r) => {
            const cover = routineCover(r);
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => navigate('/routines')}
                className="glass-photo relative h-36 w-[132px] shrink-0 overflow-hidden rounded-2xl text-left active:scale-[0.98]"
              >
                {cover && <img src={cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-80" />}
                <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/25" />
                <span className="absolute inset-x-0 bottom-0 block p-3 font-display text-base leading-[1.05] font-extrabold tracking-wide text-white uppercase">
                  {r.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Your stats */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="heading">Your stats</h2>
          <button
            type="button"
            onClick={() => navigate('/analytics')}
            className="flex min-h-9 items-center gap-0.5 text-sm font-semibold text-accent"
          >
            View all
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <StatTile Icon={FlameIcon} color="var(--macro-fat)" value={String(eatenToday)} label="Calories" onClick={() => navigate('/nutrition')} />
          <StatTile Icon={Dumbbell} color="var(--color-accent)" value={String(completed.length)} label="Workouts" onClick={() => navigate('/analytics')} />
          <StatTile
            Icon={Star}
            color="var(--macro-carbs)"
            value={levelInfo.totalXP >= 1000 ? `${(levelInfo.totalXP / 1000).toFixed(1)}k` : String(levelInfo.totalXP)}
            label="XP"
            onClick={() => navigate('/profile')}
          />
        </div>
      </section>

      <button
        type="button"
        onClick={() => navigate('/music')}
        className="soft-glass flex min-h-14 w-full items-center gap-3 rounded-2xl border px-4 text-left active:scale-[0.99]"
      >
        <Music2 className="h-5 w-5 shrink-0 text-accent" />
        <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">Workout music</span>
        <span className="text-xs font-semibold text-muted">Soon</span>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
      </button>

      {!settings.isPro && (
        <button
          type="button"
          onClick={() => openPaywall('ATROVA Pro')}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-sm font-semibold text-muted active:bg-elevated"
        >
          <ProBadge /> Themes, fonts, plans and more
        </button>
      )}

      <StreakSheet
        open={streakOpen}
        streak={streak}
        week={streakWeek}
        onSick={() => setSickOpen(true)}
        onUndoSick={undoSick}
        onClose={() => setStreakOpen(false)}
      />

      {achOpen && <AchievementsSheet unlocked={achievements} onClose={() => setAchOpen(false)} />}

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
