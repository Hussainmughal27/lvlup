import React, { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { APP_CONFIG } from '../config/app';
import { BrandHero } from '../components/BrandHero';
import { Button } from '../components/ui/Button';
import { t } from '../i18n';
import { Experience, Goal, Sex, UserSettings } from '../types/fitness';
import { GYM_PRESETS, unavailableFor } from '../utils/gym';
import { generatePlan, goalHint, goalLabel } from '../utils/planGenerator';
import { bmi, bmiLabel, cleanName, LIMITS, OPTIONAL_LIMITS, parseBounded } from '../utils/profile';
import { defaultWeekdays } from '../utils/program';
import { WeekdayPicker } from '../components/WeekdayPicker';
import { LegalPage } from '../components/LegalPage';
import { Portal } from '../components/ui/Portal';

export type ProfileInput = Pick<
  UserSettings,
  | 'displayName'
  | 'ageYears'
  | 'heightCm'
  | 'weightKg'
  | 'goal'
  | 'sex'
  | 'experience'
  | 'trainingDays'
  | 'trainWeekdays'
  | 'goalWeightKg'
  | 'waistCm'
  | 'unavailableExercises'
>;

interface WelcomeProps {
  initial: UserSettings;
  onComplete: (profile: ProfileInput) => void;
}

const GOALS_BY_SEX: Record<'female' | 'male' | 'other', Goal[]> = {
  female: ['shape', 'fat_loss', 'muscle_gain', 'strength', 'general'],
  male: ['muscle_gain', 'shape', 'fat_loss', 'strength', 'general'],
  other: ['shape', 'muscle_gain', 'fat_loss', 'strength', 'general'],
};
const SEX_OPTIONS: { id: Sex; label: string }[] = [
  { id: 'female', label: 'Woman' },
  { id: 'male', label: 'Man' },
  { id: 'other', label: 'Other' },
];
const EXPERIENCE_OPTIONS: { id: Experience; label: string; hint: string }[] = [
  { id: 'beginner', label: 'Beginner', hint: 'New, or less than 6 months' },
  { id: 'intermediate', label: 'Intermediate', hint: '6 months to 2 years' },
  { id: 'advanced', label: 'Advanced', hint: 'More than 2 years' },
];
const INPUT_STEPS = 6;
const FINAL_STEP = 7;

const inputClass =
  'mt-2 min-h-14 w-full rounded-2xl border border-line bg-surface px-4 text-base text-ink placeholder:text-muted focus:border-accent focus:outline-none';

export const Welcome: React.FC<WelcomeProps> = ({ initial, onComplete }) => {
  // 0 intro, 1 name, 2 about you, 3 your body, 4 goal, 5 level and days, 6 gym, 7 your plan
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initial.displayName);
  const [age, setAge] = useState(initial.ageYears?.toString() ?? '');
  const [height, setHeight] = useState(initial.heightCm?.toString() ?? '');
  const [weight, setWeight] = useState(initial.weightKg?.toString() ?? '');
  const [sex, setSex] = useState<Sex | null>(initial.sex);
  const [goal, setGoal] = useState<Goal>(initial.goal);
  const [experience, setExperience] = useState<Experience>(initial.experience);
  const [goalWeight, setGoalWeight] = useState(initial.goalWeightKg?.toString() ?? '');
  const [waist, setWaist] = useState(initial.waistCm?.toString() ?? '');
  const [weekdays, setWeekdays] = useState<number[]>(
    initial.trainWeekdays ?? defaultWeekdays(initial.trainingDays)
  );
  const days = weekdays.length;
  const [legalOpen, setLegalOpen] = useState(false);
  const [gym, setGym] = useState<(typeof GYM_PRESETS)[number]['id']>('full');

  const cleanedName = cleanName(name);
  const ageNum = parseBounded(age, LIMITS.age);
  const heightNum = parseBounded(height, LIMITS.height);
  const weightNum = parseBounded(weight, LIMITS.weight);

  const goalWeightNum = parseBounded(goalWeight, OPTIONAL_LIMITS.goalWeight);
  const waistNum = parseBounded(waist, OPTIONAL_LIMITS.waist);

  const aboutTouched = age !== '';
  const aboutValid = ageNum !== null && sex !== null;
  const bodyTouched = height !== '' || weight !== '';
  const bodyRequiredValid = heightNum !== null && weightNum !== null;
  // Optional fields may stay empty, but if filled they must make sense
  const optionalValid =
    (goalWeight === '' || goalWeightNum !== null) && (waist === '' || waistNum !== null);
  const bmiValue = bodyRequiredValid ? bmi(weightNum, heightNum) : null;

  const canNext =
    step === 1
      ? cleanedName.length > 0
      : step === 2
        ? aboutValid
        : step === 3
          ? bodyRequiredValid && optionalValid
          : step === 5
            ? weekdays.length >= 2
            : true;

  const next = () => {
    if (canNext) setStep((s) => Math.min(FINAL_STEP, s + 1));
  };

  const unavailable = unavailableFor(GYM_PRESETS.find((p) => p.id === gym)?.has ?? []);
  // Shown on the last step so the person sees what they are getting before they start
  const preview =
    step === FINAL_STEP
      ? generatePlan({ goal, daysPerWeek: days, unavailable, sex, experience })
      : null;

  const finish = () =>
    onComplete({
      displayName: cleanedName,
      ageYears: ageNum,
      heightCm: heightNum,
      weightKg: weightNum,
      goal,
      sex,
      experience,
      trainingDays: days,
      trainWeekdays: [...weekdays].sort((a, b) => a - b),
      goalWeightKg: goalWeightNum,
      waistCm: waistNum,
      unavailableExercises: unavailable,
    });

  if (step === 0) {
    return (
      <div className="flex min-h-dvh flex-col justify-between px-6 pt-16 pb-10">
        <div key="intro" className="anim-page">
          <h1 className="text-6xl font-black tracking-tight text-accent">
            {APP_CONFIG.name}
          </h1>
          <p className="mt-3 text-lg font-semibold text-muted">
            {APP_CONFIG.tagline}
          </p>
        </div>
        <BrandHero className="anim-pop mx-auto w-full max-w-[300px]" />
        <div className="space-y-3">
          <Button size="lg" full onClick={next}>
            {t('welcome.getStarted')}
          </Button>
          <p className="text-center text-xs leading-snug text-muted">
            By continuing you accept the{' '}
            <button type="button" onClick={() => setLegalOpen(true)} className="font-bold text-accent underline">
              Terms, Privacy and health notice
            </button>
            . Your data stays on this phone.
          </p>
        </div>
        {legalOpen && (
          <Portal>
            <div className="anim-fade fixed inset-0 z-50 overflow-y-auto bg-bg px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-10">
              <div className="mx-auto max-w-[480px] space-y-4">
                <button
                  type="button"
                  onClick={() => setLegalOpen(false)}
                  className="flex min-h-11 items-center gap-2 text-sm font-bold text-muted"
                >
                  <ArrowLeft className="h-5 w-5" />
                  Back
                </button>
                <h2 className="text-xl font-black">Privacy, terms and health</h2>
                <LegalPage />
              </div>
            </div>
          </Portal>
        )}
      </div>
    );
  }

  if (step === FINAL_STEP) {
    return (
      <div className="flex min-h-dvh flex-col justify-between px-6 pt-24 pb-10">
        <div key="final" className="anim-page">
          <span className="anim-pop flex h-16 w-16 items-center justify-center rounded-3xl bg-accent text-accent-ink">
            <Check className="h-9 w-9 stroke-[3]" />
          </span>
          <h1 className="mt-6 text-3xl leading-tight font-black">
            {t('welcome.finalTitle', { name: cleanedName })}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted">
            {t('welcome.finalBody')}
          </p>
          {preview && (
            <div className="mt-5 space-y-2 rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs font-bold tracking-wider text-muted uppercase">Your plan</p>
              <p className="text-lg font-black">{preview.name}</p>
              <p className="text-xs font-semibold text-muted">
                {goalLabel(goal, sex)} · {preview.days.length} workouts a week · {experience}
              </p>
              <ul className="space-y-1 pt-1">
                {preview.days.map((d) => (
                  <li key={d.name} className="flex justify-between gap-3 text-sm">
                    <span className="truncate font-semibold">{d.name}</span>
                    <span className="shrink-0 font-mono text-xs text-muted">{d.exercises.length} exercises</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <Button size="lg" full onClick={finish}>
          {t('welcome.letsGo')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col px-6 pt-8 pb-10">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => s - 1)}
          aria-label={t('welcome.back')}
          className="flex h-12 w-12 items-center justify-center liquid-ctl text-ink"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {Array.from({ length: INPUT_STEPS }, (_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i + 1 === step
                  ? 'w-8 bg-accent'
                  : i + 1 < step
                    ? 'w-4 bg-accent/60'
                    : 'w-4 bg-line'
              }`}
            />
          ))}
        </div>
        <span className="w-12 text-right text-xs font-semibold text-muted">
          {t('welcome.stepLabel', { current: step, total: INPUT_STEPS })}
        </span>
      </div>

      <div key={step} className="anim-page mt-10 flex-1">
        {step === 1 && (
          <>
            <h1 className="text-3xl font-black">{t('welcome.nameTitle')}</h1>
            <p className="mt-2 text-sm text-muted">{t('welcome.nameHint')}</p>
            <input
              type="text"
              value={name}
              autoFocus
              maxLength={30}
              autoComplete="given-name"
              autoCapitalize="words"
              placeholder={t('welcome.namePlaceholder')}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') next();
              }}
              className={inputClass}
            />
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="text-3xl font-black">About you</h1>
            <p className="mt-2 text-sm text-muted">
              This helps us pick exercises and calorie targets that fit you.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-2" role="radiogroup" aria-label="I am">
              {SEX_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={sex === o.id}
                  onClick={() => {
                    setSex(o.id);
                    // A sensible first goal, still changeable on the next steps
                    setGoal(o.id === 'male' ? 'muscle_gain' : 'shape');
                  }}
                  className={`min-h-14 rounded-2xl border text-base font-bold ${
                    sex === o.id
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-line bg-surface text-ink active:bg-elevated'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <label className="mt-6 block">
              <span className="text-sm font-bold">{t('welcome.age')}</span>
              <input
                type="text"
                inputMode="numeric"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className={inputClass}
              />
            </label>
            {aboutTouched && ageNum === null && (
              <p className="mt-3 text-xs font-semibold text-danger">{t('welcome.invalid')}</p>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="text-3xl font-black">Your body</h1>
            <p className="mt-2 text-sm text-muted">Height and weight are needed. The rest is optional.</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-sm font-bold">Height (cm)</span>
                <input type="text" inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value)} className={inputClass} />
              </label>
              <label className="block">
                <span className="text-sm font-bold">Weight (kg)</span>
                <input type="text" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} className={inputClass} />
              </label>
            </div>
            {bodyTouched && !bodyRequiredValid && (
              <p className="mt-3 text-xs font-semibold text-danger">{t('welcome.invalid')}</p>
            )}
            {bmiValue !== null && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
                <div>
                  <p className="text-xs font-bold tracking-wider text-muted uppercase">BMI</p>
                  <p className="font-mono text-2xl font-black text-accent">{bmiValue}</p>
                </div>
                <p className="max-w-[60%] text-right text-xs leading-snug text-muted">
                  Your BMI is {bmiLabel(bmiValue)}. It is only a rough guide and does not show muscle or body shape.
                </p>
              </div>
            )}
            <p className="mt-6 text-sm font-bold">Optional</p>
            <div className="mt-1 grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-semibold text-muted">Goal weight (kg)</span>
                <input type="text" inputMode="decimal" value={goalWeight} onChange={(e) => setGoalWeight(e.target.value)} className={inputClass} />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-muted">Waist (cm)</span>
                <input type="text" inputMode="decimal" value={waist} onChange={(e) => setWaist(e.target.value)} className={inputClass} />
              </label>
            </div>
            {!optionalValid && (
              <p className="mt-3 text-xs font-semibold text-danger">{t('welcome.invalid')}</p>
            )}
          </>
        )}

        {step === 4 && (
          <>
            <h1 className="text-3xl font-black">{t('welcome.goalTitle')}</h1>
            <div className="mt-6 space-y-2.5">
              {GOALS_BY_SEX[sex ?? 'other'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGoal(g)}
                  className={`flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2 text-left ${
                    goal === g
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-line bg-surface text-ink active:bg-elevated'
                  }`}
                >
                  <span>
                    <span className="block text-base font-bold">{goalLabel(g, sex)}</span>
                    <span className="block text-xs font-medium text-muted">{goalHint(g, sex)}</span>
                  </span>
                  {goal === g && <Check className="h-5 w-5 shrink-0" />}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 5 && (
          <>
            <h1 className="text-3xl font-black">Your training</h1>
            <p className="mt-2 text-sm text-muted">This sets how hard the plan starts and how many days it has.</p>
            <div className="mt-6 space-y-2.5">
              {EXPERIENCE_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setExperience(o.id)}
                  className={`flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2 text-left ${
                    experience === o.id
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-line bg-surface text-ink active:bg-elevated'
                  }`}
                >
                  <span>
                    <span className="block text-base font-bold">{o.label}</span>
                    <span className="block text-xs font-medium text-muted">{o.hint}</span>
                  </span>
                  {experience === o.id && <Check className="h-5 w-5 shrink-0" />}
                </button>
              ))}
            </div>
            <p className="mt-6 text-sm font-bold">Which days do you train?</p>
            <p className="mt-1 text-xs text-muted">Tap a day to train on it. The other days are rest days.</p>
            <div className="mt-3">
              <WeekdayPicker selected={weekdays} onChange={setWeekdays} />
            </div>
            <p className="mt-3 text-sm font-semibold">
              {weekdays.length < 2
                ? 'Pick at least 2 days.'
                : `${weekdays.length} workouts a week, ${7 - weekdays.length} rest ${7 - weekdays.length === 1 ? 'day' : 'days'}.`}
            </p>
            {days >= 6 && (
              <p className="mt-1 text-xs font-medium text-muted">
                {days === 7
                  ? 'Seven days leaves no full rest day. The last workout is light cardio and core, and every 4th week is an easier deload week.'
                  : 'Six days leaves one rest day. Sleep well and keep every 4th week as the easier deload week.'}
              </p>
            )}
          </>
        )}

        {step === 6 && (
          <>
            <h1 className="text-3xl font-black">Where do you train?</h1>
            <p className="mt-2 text-sm text-muted">
              Your plan only uses what you have. You can switch single machines on or off later in Profile.
            </p>
            <div className="mt-6 space-y-2.5">
              {GYM_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setGym(p.id)}
                  className={`flex min-h-16 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2 text-left ${
                    gym === p.id
                      ? 'border-accent bg-accent/10 text-accent'
                      : 'border-line bg-surface text-ink active:bg-elevated'
                  }`}
                >
                  <span>
                    <span className="block text-base font-bold">{p.label}</span>
                    <span className="block text-xs font-medium text-muted">{p.hint}</span>
                  </span>
                  {gym === p.id && <Check className="h-5 w-5 shrink-0" />}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <Button size="lg" full disabled={!canNext} onClick={next}>
        {t('welcome.next')}
      </Button>
    </div>
  );
};
