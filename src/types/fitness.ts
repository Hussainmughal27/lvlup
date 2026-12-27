export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'core'
  | 'cardio';

export type EquipmentType =
  | 'dumbbell'
  | 'cable'
  | 'machine'
  | 'barbell'
  | 'bodyweight'
  | 'kettlebell'
  | 'band';

export type LoadType = 'weight' | 'assist' | 'time' | 'bodyweight';

export interface ExerciseMedia {
  frames: string[];
  video?: string;
  poster?: string;
}

export interface Exercise {
  id: string;
  name: string;
  muscle: MuscleGroup;
  equipment: EquipmentType;
  loadType?: LoadType;
  cues: string[];
  media: ExerciseMedia | null;
  instructions?: string[];
}

export interface TrainingBlock {
  id: string;
  name: string;
  weeks: [number, number];
  // Sessions of this block. Blocks without their own days use the default plan days.
  days?: Record<string, PlannedExercise[]>;
  // Short description. Generated programs carry their own text.
  focus?: string;
}

export type WeekdayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface PlannedExercise {
  exerciseId: string;
  sets: number;
  reps: string;
}

export interface TrainingPlan {
  blocks: TrainingBlock[];
  week_template: Record<WeekdayKey, string>;
  days: Record<string, PlannedExercise[]>;
}

export type StartPage = 'home' | 'workout' | 'analytics' | 'profile';
export type Tone = 'clean' | 'spicy' | 'hype' | 'off';
export type WeightUnit = 'kg' | 'lbs';

export interface BodyEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
  waistCm: number | null;
}

export type Sex = 'female' | 'male' | 'other';
export type Experience = 'beginner' | 'intermediate' | 'advanced';

/** The person's own weekly program, built from onboarding or a routine they chose. */
export interface Program {
  id: string;
  name: string;
  goal: Goal;
  days: { name: string; exercises: PlannedExercise[] }[];
  // Monday to Sunday: index into days, or null for a rest day.
  schedule: (number | null)[];
}

export interface MealReminder {
  id: string;
  label: string;
  time: string; // "HH:MM", 24 hour
  on: boolean;
}

export interface Meal {
  id: string;
  name: string;
  kcal: number;
  proteinG: number;
  // Added at this time (ms), so the day list stays in the order eaten.
  at: number;
  // Set for foods added from the list or by amount, so the same food adds up in one entry.
  key?: string;
  servings?: number; // how many portions, kcal and protein are for this many
  perKcal?: number; // for one portion
  perProteinG?: number;
  perCarbsG?: number;
  perFatG?: number;
  carbsG?: number;
  fatG?: number;
}

export type SetType = 'working' | 'warmup' | 'drop' | 'failure';

export type Goal = 'muscle_gain' | 'fat_loss' | 'strength' | 'general' | 'shape';

export interface UserSettings {
  startDate: string; // YYYY-MM-DD
  locale: 'en';
  restSeconds: number;
  displayName: string;
  ageYears: number | null;
  heightCm: number | null;
  weightKg: number | null;
  goal: Goal;
  tone: Tone;
  // Spoken and written coach lines. Off until the user turns them on.
  coach: boolean;
  weightUnit: WeightUnit;
  onboarded: boolean;
  // Days marked as sick: they never break the streak
  sickDays: string[];
  lastBackupAt: number | null;
  // Exercises the user's gym does not have (machines, cables...). Hidden from
  // swap/add pickers and the library by default.
  unavailableExercises: string[];
  // Routines the user built or saved themselves.
  customRoutines: Routine[];
  sex: Sex | null;
  experience: Experience;
  // Days a week the person wants to train (2 to 7).
  trainingDays: number;
  // Weekdays the person trains, 0 = Monday ... 6 = Sunday. null = spread automatically (Sunday off).
  trainWeekdays: number[] | null;
  // Optional body details from onboarding.
  goalWeightKg: number | null;
  waistCm: number | null;
  // Daily workout reminder time "HH:MM", or null when not set up.
  reminderTime: string | null;
  // Weight (and optional waist) entries, one per day, oldest first.
  bodyLog: BodyEntry[];
  // null = the original built-in program (kept for people who started before programs existed).
  program: Program | null;
  // Food log by local date (YYYY-MM-DD). Old days are dropped after about four months.
  mealLog: Record<string, Meal[]>;
  // Times to be reminded to eat. They go to the calendar as a file, since a web app cannot ring when closed.
  mealReminders: MealReminder[];
  // Pro. There is no billing yet: this flag is switched on from Settings for testing.
  isPro: boolean;
  // Page the app opens on (Pro). Free always opens on Home.
  startPage: StartPage;
}

export interface SetLog {
  weightKg: number;
  reps: number; // stores seconds when loadType === 'time'
  done: boolean;
  setType?: SetType;
}

export interface ExerciseBest {
  maxWeightKg: number;
  minAssistKg: number | null;
  maxEstimated1RM: number;
  maxReps: number;
}

export interface ExerciseHistoryEntry {
  date: string;
  sessionKey: string;
  title?: string;
  loadType?: LoadType;
  sets: SetLog[];
  note?: string;
}

export interface ExerciseLog {
  exerciseId: string;
  targetSets: number;
  targetReps: string;
  sets: SetLog[];
  // Snapshot taken when the workout starts, so renaming or editing an
  // exercise later never rewrites old history.
  name?: string;
  muscle?: MuscleGroup;
  loadType?: LoadType;
  // Rest between sets for this exercise in this session (seconds)
  restSeconds?: number;
  note?: string;
}

export interface WorkoutSession {
  id: string;
  date: string; // local YYYY-MM-DD
  sessionKey: string;
  title?: string; // set for routine workouts (sessionKey is then routine:<id>)
  weekNumber: number;
  status: 'in_progress' | 'completed';
  startedAt: number;
  finishedAt?: number;
  exercises: ExerciseLog[];
}

export type XPEventKind = 'workout' | 'pr' | 'weekly';

/** One XP award. The id is built from what earned it, so it can only be paid once. */
export interface XPEvent {
  id: string;
  kind: XPEventKind;
  xp: number;
  date: string; // local YYYY-MM-DD
  sessionId: string;
  exerciseId?: string; // set for 'pr'
  createdAt: number;
}

export interface AchievementState {
  id: string;
  unlockedAt: number;
}

/** A photo or video attached to a workout, usually to one set. The file itself lives in IndexedDB. */
export interface MediaAsset {
  id: string;
  sessionId: string;
  exerciseId: string;
  setIndex: number | null; // null = whole exercise
  kind: 'video' | 'photo';
  mime: string;
  durationMs: number; // 0 for photos and unknown lengths
  sizeBytes: number;
  createdAt: number;
}

export interface Routine {
  id: string;
  name: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  daysPerWeek: string;
  goal: string;
  // Which main goal it suits, used for the filter chips and the "for you" order.
  focus?: Goal;
  description: string;
  days: { name: string; exercises: { exerciseId: string; sets: number; reps: string }[] }[];
}

export interface BackupPayload {
  // 1 = before XP existed. 2 adds xpEvents and achievements.
  version: 1 | 2;
  exportedAt: string;
  settings: UserSettings;
  sessions: WorkoutSession[];
  xpEvents?: XPEvent[];
  achievements?: AchievementState[];
}
