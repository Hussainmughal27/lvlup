import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, ChevronRight, Compass, Dumbbell, Flame as FlameIcon, HeartPulse, Music2, Play, Star } from 'lucide-react';
import { WorkoutPickerSheet } from '../components/WorkoutPickerSheet';
import { BrandHeader } from '../components/BrandHeader';
import { AchievementsSheet } from '../components/AchievementsSheet';
import { SickSheet } from '../components/SickSheet';
import { StreakSheet, DayState } from '../components/StreakSheet';
import { Flame } from '../components/Flame';
import { LevelInfo } from '../utils/level';
import { navigate } from '../router';
import { dayTotals } from '../utils/nutrition';
import { getLocalDateISO } from '../storage';
import { computeStreak, flameTier } from '../utils/streak';
import { t } from '../i18n';
import { weekTemplate } from '../utils/schedule';
import { ROUTINES, routineCover, routineIsFree } from '../utils/routines';
import { openPaywall } from '../utils/paywall';
import { currentSong, usePlayer } from '../utils/musicPlayer';
import { ProBadge } from '../components/PaywallSheet';
import { AchievementState, UserSettings, WorkoutSession } from '../types/fitness';
import {
  getProgramProgress,
  getTodayWeekdayKey,
  getWeekDates,
  PLAN,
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

/** A square-ish shortcut at the top of Home. */
const Widget: React.FC<{
  Icon: React.FC<{ className?: string; strokeWidth?: number }>;
  title: string;
  sub: string;
  live?: boolean;
  onClick: () => void;
}> = ({ Icon, title, sub, live, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="soft-glass flex min-h-[104px] flex-col justify-between rounded-2xl border p-4 text-left active:scale-[0.97]"
  >
    <span className="flex items-center justify-between">
      <Icon className="h-6 w-6 text-accent" strokeWidth={2.2} />
      {live && <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-accent" />}
    </span>
    <span className="min-w-0">
      <span className="block font-display text-xl leading-none font-extrabold tracking-wide uppercase">{title}</span>
      <span className="mt-1.5 block truncate text-xs text-muted">{sub}</span>
    </span>
  </button>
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
  const player = usePlayer();
  const nowSong = currentSong(player);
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
  const todaySessionKey = hasPlan ? PLAN.week_template[getTodayWeekdayKey(now)] : 'rest';
  const isRestDay = todaySessionKey === 'rest';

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
  const completedToday = completed.find((s) => s.date === todayISO);

  // The bottom-right shortcut: resume, today's plan, a quick pick on a rest day, or an empty workout
  const startShortcut = () => {
    if (inProgressSession) onStartWorkout();
    else if (hasPlan && !isRestDay && !completedToday) onStartWorkout();
    else if (hasPlan) setPickerOpen(true);
    else onStartEmpty();
  };
  const eatenToday = dayTotals(settings.mealLog[getLocalDateISO(now)] ?? []).kcal;
  return (
    <div className="space-y-5 px-4 pt-4 pb-40">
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

      {/* Discover and Music */}
      <div className="grid grid-cols-2 gap-3">
        <Widget Icon={Compass} title="Discover" sub="Guides and ideas" onClick={() => navigate('/discover')} />
        <Widget
          Icon={Music2}
          title="Music"
          sub={nowSong ? nowSong.name : 'Your songs, Spotify'}
          live={player.playing}
          onClick={() => navigate('/music')}
        />
      </div>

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

      {!settings.isPro && (
        <button
          type="button"
          onClick={() => openPaywall('ATROVA Pro')}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-sm font-semibold text-muted active:bg-elevated"
        >
          <ProBadge /> Themes, fonts, plans and more
        </button>
      )}

      {!(streakOpen || achOpen || sickOpen || pickerOpen) && createPortal(
        <div className="pointer-events-none fixed bottom-0 left-1/2 z-20 w-full max-w-[480px] -translate-x-1/2">
          <button
            type="button"
            onClick={startShortcut}
            className="pointer-events-auto absolute right-4 flex h-14 items-center gap-2 rounded-full bg-accent pr-6 pl-5 text-[15px] font-extrabold text-accent-ink shadow-[0_8px_24px_rgb(0_0_0/0.35)] active:scale-95"
            style={{ bottom: 'calc(env(safe-area-inset-bottom) + 88px)', transition: 'transform 0.15s' }}
          >
            <Play className="h-5 w-5" fill="currentColor" />
            {inProgressSession ? 'Resume' : 'Start workout'}
          </button>
        </div>,
        document.body,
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
