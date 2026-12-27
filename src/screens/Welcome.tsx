import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight, Dumbbell } from 'lucide-react';
import { assetUrl } from '../utils/assetUrl';
import { PracticeSet } from '../components/PracticeSet';
import { BrandHeader } from '../components/BrandHeader';
import { Button } from '../components/ui/Button';
import { t } from '../i18n';
import { Experience, Goal, Sex, UserSettings } from '../types/fitness';
import { GYM_PRESETS, unavailableFor } from '../utils/gym';
import { goalHint, goalLabel } from '../utils/planGenerator';
import { dailyTargets } from '../utils/nutrition';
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
  'min-h-14 w-full rounded-xl border border-line bg-surface px-4 text-base text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15';

function SetupField({ label, unit, value, setValue, limits, integer = false }: {
  label: string;
  unit: string;
  value: string;
  setValue: (v: string) => void;
  limits: readonly [number, number];
  integer?: boolean;
}) {
  const [visited, setVisited] = useState(false);
  const invalid = visited && value !== '' && parseBounded(value, limits) === null;
  return (
    <label className="block text-sm font-semibold">
      {label}
      <span className="relative mt-2 block">
        <input
          type="text" inputMode={integer ? 'numeric' : 'decimal'} value={value}
          onChange={e => setValue(e.target.value)} onBlur={() => setVisited(true)}
          aria-invalid={invalid} className={`${inputClass} pe-14 tabular-nums aria-invalid:border-danger`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-medium text-muted">{unit}</span>
      </span>
      {invalid && <span role="alert" className="mt-2 block text-xs text-danger">Enter {limits[0]}–{limits[1]} {unit}</span>}
    </label>
  );
}

export const Welcome: React.FC<WelcomeProps> = ({ initial, onComplete }) => {
  // 0 intro, 1 name, 2 about you, 3 your body, 4 goal, 5 level and days, 6 gym, 7 your plan
  const [practice, setPractice] = useState(false);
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

  const aboutValid = ageNum !== null && sex !== null;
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
  // Shown on the last step: a starting calorie target from what they told us
  const targets = dailyTargets({ sex, ageYears: ageNum, heightCm: heightNum, weightKg: weightNum, goal, trainingDays: days });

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
      <div className="flex min-h-dvh flex-col pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="px-4 py-3"><BrandHeader /></div>
        <div className="relative flex h-[clamp(160px,30dvh,212px)] items-end overflow-hidden bg-black p-4 text-white">
          <img src={assetUrl('media/home/4753987.jpg')} alt="" className="absolute inset-0 h-full w-full object-cover opacity-70 grayscale" />
          <h1 className="relative text-5xl leading-[0.95] font-bold">Your first<br />workout</h1>
        </div>
        <div className="flex-1 px-4 py-4">
          <h2 className="text-xl font-bold">Try the workout log</h2>
          <p className="mt-1 mb-4 text-sm text-muted">Practice one set without saving it. No equipment or account needed.</p>
          <button className="home-row" onClick={next}><Dumbbell size={20} />
            <span>Skip practice<span className="block text-sm font-medium text-muted">Go straight to setup</span></span>
            <ChevronRight className="ml-auto" size={16} />
          </button>
          <details className="group border-b border-line">
            <summary className="home-row cursor-pointer list-none"><BookOpen size={20} />What is a set?<ChevronRight className="ml-auto group-open:rotate-90" size={16} /></summary>
            <p className="pb-3 text-sm text-muted">A repetition is one movement. A set is a group of repetitions you do before taking a break.</p>
          </details>
        </div>
        {practice && <Portal><PracticeSet onClose={() => setPractice(false)} onContinue={() => { setPractice(false); next(); }} /></Portal>}
        <div className="space-y-2 px-4">
          <Button size="lg" full onClick={() => setPractice(true)}>Try a practice set <ArrowRight size={18} /></Button>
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
      <div className="flex min-h-dvh flex-col justify-between px-4 pt-12 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div key="final" className="anim-page">
          <span className="anim-pop flex h-16 w-16 items-center justify-center rounded-3xl bg-accent text-accent-ink">
            <Check className="h-9 w-9 stroke-[3]" />
          </span>
          <h1 className="mt-6 text-4xl leading-tight font-bold [overflow-wrap:anywhere]">
            {t('welcome.finalTitle', { name: cleanedName })}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted">
            {t('welcome.finalBody')}
          </p>
          <div className="mt-6 border-y border-line py-4">
            <p className="section-label">{goalLabel(goal, sex)}</p>
            {targets ? (
              <div className="mt-3 grid grid-cols-3 divide-x divide-line text-center">
                <div>
                  <p className="num-lg">{targets.kcal}</p>
                  <p className="caption mt-1">kcal a day</p>
                </div>
                <div>
                  <p className="num-lg">{targets.proteinG} g</p>
                  <p className="caption mt-1">protein</p>
                </div>
                <div>
                  <p className="num-lg">{days}</p>
                  <p className="caption mt-1">days a week</p>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm font-semibold">{days} days a week</p>
            )}
          </div>
        </div>
        <div className="mt-4">
          <Button size="lg" full onClick={finish}>
            {t('welcome.letsGo')}
          </Button>
          <button className="min-h-11 w-full text-sm font-semibold text-muted" onClick={() => setStep(INPUT_STEPS)}>Review answers</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => s - 1)}
          aria-label={t('welcome.back')}
          className="flex h-12 w-12 items-center justify-center liquid-ctl text-ink"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="mx-4 flex flex-1 gap-1" aria-hidden="true">
          {Array.from({ length: INPUT_STEPS }, (_, i) => (
            <span
              key={i}
              className={`h-1 flex-1 rounded-full ${i < step ? 'bg-signal' : 'bg-line'}`}
            />
          ))}
        </div>
        <span className="shrink-0 whitespace-nowrap text-right text-xs font-semibold text-muted">
          {t('welcome.stepLabel', { current: step, total: INPUT_STEPS })}
        </span>
      </div>

      <div key={step} className="anim-page mt-4 flex-1 pb-5">
        {step === 1 && (
          <>
            <h1 className="text-[34px] leading-[1.08] font-bold">{t('welcome.nameTitle')}</h1>
            <p className="mt-2 text-sm text-muted">{t('welcome.nameHint')}</p>
            <input
              type="text"
              value={name}
              aria-label={t('welcome.namePlaceholder')}
              enterKeyHint="next"
              autoFocus
              maxLength={30}
              autoComplete="given-name"
              autoCapitalize="words"
              placeholder={t('welcome.namePlaceholder')}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') next();
              }}
              className={`${inputClass} mt-6`}
            />
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="text-[34px] leading-[1.08] font-bold">About you</h1>
            <p className="mt-2 text-sm text-muted">
              These details help estimate your daily nutrition needs.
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
                      : 'border-line text-ink'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <div className="mt-6">
              <SetupField label={t('welcome.age')} unit="years" value={age} setValue={setAge} limits={LIMITS.age} integer />
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="text-[34px] leading-[1.08] font-bold">Measurements</h1>
            <p className="mt-2 text-sm text-muted">Enter your height and weight. You can update both in Profile.</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <SetupField label="Height" unit="cm" value={height} setValue={setHeight} limits={LIMITS.height} integer />
              <SetupField label="Weight" unit="kg" value={weight} setValue={setWeight} limits={LIMITS.weight} />
            </div>
            {bmiValue !== null && (
              <div className="mt-4 flex items-center justify-between gap-4 border-y border-line py-3">
                <div>
                  <p className="text-xs font-bold tracking-wider text-muted uppercase">BMI</p>
                  <p className="num-display text-2xl font-black text-accent">{bmiValue}</p>
                </div>
                <p className="flex-1 text-sm leading-snug text-muted">
                  {ageNum && ageNum < 18 ? 'For teens, BMI needs to be interpreted by age and sex.' : `BMI is ${bmiLabel(bmiValue)}. It doesn’t distinguish muscle from fat.`}
                </p>
              </div>
            )}
            <p className="section-label mt-5">Optional</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <SetupField label="Goal weight" unit="kg" value={goalWeight} setValue={setGoalWeight} limits={OPTIONAL_LIMITS.goalWeight} />
              <SetupField label="Waist" unit="cm" value={waist} setValue={setWaist} limits={OPTIONAL_LIMITS.waist} />
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <h1 className="text-[34px] leading-[1.08] font-bold">{t('welcome.goalTitle')}</h1>
            <div className="mt-4 divide-y divide-line border-y border-line">
              {GOALS_BY_SEX[sex ?? 'other'].map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-pressed={goal === g}
                  onClick={() => setGoal(g)}
                  className={`flex min-h-16 w-full items-center justify-between gap-3 py-3 text-left ${
                    goal === g
                      ? 'text-accent'
                      : 'text-ink'
                  }`}
                >
                  <span>
                    <span className="block text-base font-bold">{goalLabel(g, sex)}</span>
                    <span className="block text-sm font-normal text-muted">{goalHint(g, sex)}</span>
                  </span>
                  {goal === g && <Check className="h-5 w-5 shrink-0" />}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 5 && (
          <>
            <h1 className="text-[34px] leading-[1.08] font-bold">Training experience</h1>
            <p className="mt-2 text-sm text-muted">How long have you been training?</p>
            <div className="mt-4 divide-y divide-line border-y border-line">
              {EXPERIENCE_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={experience === o.id}
                  onClick={() => setExperience(o.id)}
                  className={`flex min-h-16 w-full items-center justify-between gap-3 py-3 text-left ${
                    experience === o.id
                      ? 'text-accent'
                      : 'text-ink'
                  }`}
                >
                  <span>
                    <span className="block text-base font-bold">{o.label}</span>
                    <span className="block text-sm font-normal text-muted">{o.hint}</span>
                  </span>
                  {experience === o.id && <Check className="h-5 w-5 shrink-0" />}
                </button>
              ))}
            </div>
            <p className="mt-6 text-sm font-bold">Which days do you train?</p>
            <p className="mt-1 text-xs text-muted">Choose at least two days. You can change them later.</p>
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
            <h1 className="text-[34px] leading-[1.08] font-bold">Where do you train?</h1>
            <p className="mt-2 text-sm text-muted">
              Pick the closest match. Fine-tune your equipment later in Settings.
            </p>
            <div className="mt-4 divide-y divide-line border-y border-line">
              {GYM_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={gym === p.id}
                  onClick={() => setGym(p.id)}
                  className={`flex min-h-16 w-full items-center justify-between gap-3 py-3 text-left ${
                    gym === p.id
                      ? 'text-accent'
                      : 'text-ink'
                  }`}
                >
                  <span>
                    <span className="block text-base font-bold">{p.label}</span>
                    <span className="block text-sm font-normal text-muted">{p.hint}</span>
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
