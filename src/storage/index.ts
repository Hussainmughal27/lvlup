import { DBSchema, IDBPDatabase, openDB } from 'idb';
import { APP_CONFIG } from '../config/app';
import { DEFAULT_MEAL_REMINDERS } from '../utils/mealReminders';
import { isValidTime } from '../utils/reminder';
import {
  BackupPayload,
  ExerciseBest,
  ExerciseHistoryEntry,
  Experience,
  Goal,
  BodyEntry,
  Meal,
  MealReminder,
  Program,
  SetLog,
  Sex,
  StartPage,
  Tone,
  UserSettings,
  WeightUnit,
  WorkoutSession,
  XPEvent,
  AchievementState,
  MediaAsset,
  Routine,
} from '../types/fitness';

export interface StorageAdapter {
  getSettings(): Promise<UserSettings>;
  saveSettings(settings: UserSettings): Promise<void>;
  saveSession(session: WorkoutSession): Promise<void>;
  getSession(id: string): Promise<WorkoutSession | undefined>;
  deleteSession(id: string): Promise<void>;
  getInProgressSession(): Promise<WorkoutSession | undefined>;
  listSessions(limit?: number): Promise<WorkoutSession[]>;
  getLastPerformance(exerciseId: string): Promise<SetLog[] | null>;
  getLastNote(exerciseId: string): Promise<string | null>;
  getExerciseBest(exerciseId: string): Promise<ExerciseBest | null>;
  getExerciseHistory(exerciseId: string, limit?: number): Promise<ExerciseHistoryEntry[]>;
  listXPEvents(): Promise<XPEvent[]>;
  /** Saves only events whose id is new, and returns the ones that were actually added. */
  addXPEvents(events: XPEvent[]): Promise<XPEvent[]>;
  listAchievements(): Promise<AchievementState[]>;
  /** Photos and videos. The files are NOT part of the JSON backup (too big). */
  saveMedia(asset: MediaAsset, blob: Blob): Promise<void>;
  listMedia(sessionId?: string): Promise<MediaAsset[]>;
  getMediaBlob(id: string): Promise<Blob | undefined>;
  deleteMedia(id: string): Promise<void>;
  deleteAllMedia(): Promise<void>;
  /** Saves only achievements not yet unlocked, and returns the ones that were added. */
  addAchievements(items: AchievementState[]): Promise<AchievementState[]>;
  exportAll(): Promise<BackupPayload>;
  importAll(data: unknown): Promise<void>;
  clearAll(): Promise<void>;
}

interface LvlupDB extends DBSchema {
  settings: {
    key: string;
    value: UserSettings;
  };
  sessions: {
    key: string;
    value: WorkoutSession;
    indexes: { 'by-date': string };
  };
  xpEvents: {
    key: string;
    value: XPEvent;
  };
  achievements: {
    key: string;
    value: AchievementState;
  };
  media: {
    key: string;
    value: MediaAsset;
    indexes: { 'by-session': string };
  };
  mediaBlobs: {
    key: string;
    value: Blob;
  };
}

const LEGACY_SETTINGS_KEY = 'lvlup_user_settings_v1';
const SETTINGS_RECORD_KEY = 'user_settings';
const DEFAULT_REST_SECONDS = 90;
const START_PAGES: StartPage[] = ['home', 'workout', 'analytics', 'profile'];
const TONES: Tone[] = ['clean', 'spicy', 'hype', 'off'];
const WEIGHT_UNITS: WeightUnit[] = ['kg', 'lbs'];
const SEXES: Sex[] = ['female', 'male', 'other'];
const EXPERIENCES: Experience[] = ['beginner', 'intermediate', 'advanced'];
const GOALS: Goal[] = ['muscle_gain', 'fat_loss', 'strength', 'general', 'shape'];

function numberOrNull(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

/** Fills in anything missing so old saved settings and old backups keep working. */
export function normalizeSettings(raw?: Partial<UserSettings>): UserSettings {
  return {
    startDate: raw?.startDate || getNextMondayISO(),
    locale: APP_CONFIG.defaultLocale,
    restSeconds:
      typeof raw?.restSeconds === 'number'
        ? raw.restSeconds
        : DEFAULT_REST_SECONDS,
    displayName:
      typeof raw?.displayName === 'string' ? raw.displayName.slice(0, 30) : '',
    ageYears: numberOrNull(raw?.ageYears),
    heightCm: numberOrNull(raw?.heightCm),
    weightKg: numberOrNull(raw?.weightKg),
    goal: GOALS.includes(raw?.goal as Goal) ? (raw?.goal as Goal) : 'muscle_gain',
    tone: TONES.includes(raw?.tone as Tone) && raw?.tone !== 'off' ? (raw?.tone as Tone) : 'clean',
    coach: raw?.coach === true,
    weightUnit: WEIGHT_UNITS.includes(raw?.weightUnit as WeightUnit)
      ? (raw?.weightUnit as WeightUnit)
      : 'kg',
    onboarded: raw?.onboarded === true,
    sickDays: Array.isArray(raw?.sickDays)
      ? (raw?.sickDays ?? []).filter((d): d is string => typeof d === 'string')
      : [],
    lastBackupAt: typeof raw?.lastBackupAt === 'number' ? raw.lastBackupAt : null,
    unavailableExercises: Array.isArray(raw?.unavailableExercises)
      ? (raw?.unavailableExercises ?? []).filter((d): d is string => typeof d === 'string')
      : [],
    customRoutines: sanitizeRoutines(raw?.customRoutines),
    sex: SEXES.includes(raw?.sex as Sex) ? (raw?.sex as Sex) : null,
    experience: EXPERIENCES.includes(raw?.experience as Experience)
      ? (raw?.experience as Experience)
      : 'beginner',
    trainingDays:
      typeof raw?.trainingDays === 'number' && raw.trainingDays >= 2 && raw.trainingDays <= 7
        ? Math.round(raw.trainingDays)
        : 4,
    trainWeekdays: sanitizeWeekdays(raw?.trainWeekdays),
    goalWeightKg: numberOrNull(raw?.goalWeightKg),
    waistCm: numberOrNull(raw?.waistCm),
    reminderTime:
      typeof raw?.reminderTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(raw.reminderTime)
        ? raw.reminderTime
        : null,
    bodyLog: sanitizeBodyLog(raw?.bodyLog),
    program: sanitizeProgram(raw?.program),
    mealLog: sanitizeMealLog(raw?.mealLog),
    mealReminders: sanitizeMealReminders(raw?.mealReminders),
    isPro: raw?.isPro === true,
    startPage: START_PAGES.includes(raw?.startPage as StartPage) ? (raw?.startPage as StartPage) : 'home',
  };
}

function sanitizeBodyLog(value: unknown): BodyEntry[] {
  if (!Array.isArray(value)) return [];
  const byDate = new Map<string, BodyEntry>();
  for (const e of value) {
    if (!e || typeof e !== 'object') continue;
    const { date, weightKg, waistCm } = e as Partial<BodyEntry>;
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    if (typeof weightKg !== 'number' || !Number.isFinite(weightKg) || weightKg < 20 || weightKg > 400) continue;
    const waist =
      typeof waistCm === 'number' && Number.isFinite(waistCm) && waistCm >= 30 && waistCm <= 250
        ? waistCm
        : null;
    byDate.set(date, { date, weightKg, waistCm: waist });
  }
  return Array.from(byDate.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-730);
}

function sanitizeWeekdays(value: unknown): number[] | null {
  if (!Array.isArray(value)) return null;
  const days = Array.from(
    new Set(value.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))
  ).sort((a, b) => a - b);
  return days.length >= 2 ? days : null;
}

function sanitizeProgram(value: unknown): Program | null {
  if (!value || typeof value !== 'object') return null;
  const p = value as Partial<Program>;
  if (typeof p.id !== 'string' || typeof p.name !== 'string' || !Array.isArray(p.days)) return null;
  const days = p.days
    .filter((d) => d && typeof d.name === 'string' && Array.isArray(d.exercises))
    .map((d) => ({
      name: d.name.slice(0, 60),
      exercises: d.exercises
        .filter(
          (e) =>
            e &&
            typeof e.exerciseId === 'string' &&
            typeof e.sets === 'number' &&
            typeof e.reps === 'string'
        )
        .map((e) => ({
          exerciseId: e.exerciseId,
          sets: Math.min(10, Math.max(1, Math.round(e.sets))),
          reps: e.reps.slice(0, 12),
        })),
    }));
  if (days.length === 0) return null;
  const schedule: (number | null)[] = Array.from({ length: 7 }, (_, i) => {
    const v = Array.isArray(p.schedule) ? p.schedule[i] : null;
    return typeof v === 'number' && v >= 0 && v < days.length ? v : null;
  });
  if (schedule.every((v) => v === null)) return null;
  return {
    id: p.id,
    name: p.name.slice(0, 60),
    goal: GOALS.includes(p.goal as Goal) ? (p.goal as Goal) : 'general',
    days,
    schedule,
  };
}

const MEAL_DAYS_KEPT = 120;

function sanitizeMealReminders(raw: unknown): MealReminder[] {
  if (!Array.isArray(raw)) return DEFAULT_MEAL_REMINDERS.map((r) => ({ ...r }));
  const out: MealReminder[] = [];
  for (const r of raw.slice(0, 8)) {
    if (!r || typeof r !== 'object') continue;
    const { id, label, time, on } = r as Partial<MealReminder>;
    if (typeof label !== 'string' || !isValidTime(time)) continue;
    const cleaned = label.trim().slice(0, 24);
    if (cleaned === '') continue;
    out.push({
      id: typeof id === 'string' && id !== '' ? id.slice(0, 40) : generateId(),
      label: cleaned,
      time,
      on: on !== false,
    });
  }
  return out;
}

/** The optional portion fields of a meal, kept only when they make sense together. */
function sanitizeMealPortion(m: Partial<Meal>): Partial<Meal> {
  const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  if (typeof m.key !== 'string' || !finite(m.servings) || !finite(m.perKcal) || m.servings <= 0 || m.perKcal <= 0) return {};
  return {
    key: m.key.slice(0, 60),
    servings: Math.min(1000, Math.round(m.servings * 1000) / 1000),
    perKcal: Math.min(10000, m.perKcal),
    perProteinG: finite(m.perProteinG) ? Math.min(500, Math.max(0, m.perProteinG)) : 0,
    ...(finite(m.perCarbsG) ? { perCarbsG: Math.min(1000, Math.max(0, m.perCarbsG)) } : {}),
    ...(finite(m.perFatG) ? { perFatG: Math.min(500, Math.max(0, m.perFatG)) } : {}),
    ...(finite(m.carbsG) ? { carbsG: Math.min(5000, Math.max(0, Math.round(m.carbsG))) } : {}),
    ...(finite(m.fatG) ? { fatG: Math.min(2000, Math.max(0, Math.round(m.fatG))) } : {}),
  };
}

function sanitizeMealLog(value: unknown): Record<string, Meal[]> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: Record<string, Meal[]> = {};
  const dates = Object.keys(value as Record<string, unknown>)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort()
    .slice(-MEAL_DAYS_KEPT);
  for (const date of dates) {
    const list = (value as Record<string, unknown>)[date];
    if (!Array.isArray(list)) continue;
    const meals = list
      .filter(
        (m): m is Meal =>
          !!m &&
          typeof m.id === 'string' &&
          typeof m.name === 'string' &&
          typeof m.kcal === 'number' &&
          Number.isFinite(m.kcal)
      )
      .map((m) => ({
        id: m.id,
        name: m.name.slice(0, 60),
        kcal: Math.min(10000, Math.max(0, Math.round(m.kcal))),
        proteinG: typeof m.proteinG === 'number' && Number.isFinite(m.proteinG) ? Math.min(500, Math.max(0, Math.round(m.proteinG))) : 0,
        at: typeof m.at === 'number' ? m.at : 0,
        ...sanitizeMealPortion(m),
      }));
    if (meals.length > 0) out[date] = meals;
  }
  return out;
}

/** Saved routines come from storage or a backup file, so keep only well formed ones. */
function sanitizeRoutines(value: unknown): Routine[] {
  if (!Array.isArray(value)) return [];
  const out: Routine[] = [];
  for (const r of value) {
    if (!r || typeof r !== 'object') continue;
    const rec = r as Partial<Routine>;
    if (typeof rec.id !== 'string' || typeof rec.name !== 'string' || !Array.isArray(rec.days)) continue;
    const days = rec.days
      .filter((d) => d && typeof d.name === 'string' && Array.isArray(d.exercises))
      .map((d) => ({
        name: d.name.slice(0, 60),
        exercises: d.exercises
          .filter(
            (e) =>
              e &&
              typeof e.exerciseId === 'string' &&
              typeof e.sets === 'number' &&
              typeof e.reps === 'string'
          )
          .map((e) => ({ exerciseId: e.exerciseId, sets: Math.min(10, Math.max(1, Math.round(e.sets))), reps: e.reps.slice(0, 12) })),
      }))
      .filter((d) => d.exercises.length > 0);
    if (days.length === 0) continue;
    out.push({
      id: rec.id,
      name: rec.name.slice(0, 60),
      level: rec.level === 'Intermediate' || rec.level === 'Advanced' ? rec.level : 'Beginner',
      daysPerWeek: typeof rec.daysPerWeek === 'string' ? rec.daysPerWeek : String(days.length),
      goal: typeof rec.goal === 'string' ? rec.goal : 'My routine',
      description: typeof rec.description === 'string' ? rec.description : '',
      days,
    });
  }
  return out;
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function getLocalDateISO(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getNextMondayISO(fromDate = new Date()): string {
  const date = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate()
  );
  const day = date.getDay();
  const daysUntilNextMonday = day === 1 ? 7 : (8 - day) % 7;
  date.setDate(date.getDate() + daysUntilNextMonday);
  return getLocalDateISO(date);
}

class IndexedDBAdapter implements StorageAdapter {
  private dbPromise: Promise<IDBPDatabase<LvlupDB>> | null = null;

  private getDB(): Promise<IDBPDatabase<LvlupDB>> {
    if (!this.dbPromise) {
      this.dbPromise = openDB<LvlupDB>(APP_CONFIG.dbName, 3, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('settings')) {
            db.createObjectStore('settings');
          }
          if (!db.objectStoreNames.contains('sessions')) {
            const store = db.createObjectStore('sessions', { keyPath: 'id' });
            store.createIndex('by-date', 'date');
          }
          // Version 2: XP and achievements. Existing data is left untouched.
          if (!db.objectStoreNames.contains('xpEvents')) {
            db.createObjectStore('xpEvents', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('achievements')) {
            db.createObjectStore('achievements', { keyPath: 'id' });
          }
          // Version 3: workout photos and videos (details and files kept apart
          // so listing clips never loads the video files into memory).
          if (!db.objectStoreNames.contains('media')) {
            const media = db.createObjectStore('media', { keyPath: 'id' });
            media.createIndex('by-session', 'sessionId');
          }
          if (!db.objectStoreNames.contains('mediaBlobs')) {
            db.createObjectStore('mediaBlobs');
          }
        },
      });
    }
    return this.dbPromise;
  }

  async getSettings(): Promise<UserSettings> {
    const db = await this.getDB();
    const existing = await db.get('settings', SETTINGS_RECORD_KEY);
    if (existing) return normalizeSettings(existing);

    // One-time migration from Phase 1 localStorage
    try {
      const legacyRaw = localStorage.getItem(LEGACY_SETTINGS_KEY);
      if (legacyRaw) {
        const migrated = normalizeSettings(
          JSON.parse(legacyRaw) as Partial<UserSettings>
        );
        await db.put('settings', migrated, SETTINGS_RECORD_KEY);
        localStorage.removeItem(LEGACY_SETTINGS_KEY);
        return migrated;
      }
    } catch {
      // Ignore localStorage access errors
    }

    const defaults = normalizeSettings();
    await db.put('settings', defaults, SETTINGS_RECORD_KEY);
    return defaults;
  }

  async saveSettings(settings: UserSettings): Promise<void> {
    const db = await this.getDB();
    await db.put('settings', settings, SETTINGS_RECORD_KEY);
  }

  async saveSession(session: WorkoutSession): Promise<void> {
    const db = await this.getDB();
    await db.put('sessions', session);
  }

  async getSession(id: string): Promise<WorkoutSession | undefined> {
    const db = await this.getDB();
    return db.get('sessions', id);
  }

  async deleteSession(id: string): Promise<void> {
    const db = await this.getDB();
    const clips = await db.getAllFromIndex('media', 'by-session', id);
    const tx = db.transaction(['sessions', 'media', 'mediaBlobs'], 'readwrite');
    await tx.objectStore('sessions').delete(id);
    for (const clip of clips) {
      await tx.objectStore('media').delete(clip.id);
      await tx.objectStore('mediaBlobs').delete(clip.id);
    }
    await tx.done;
  }

  async saveMedia(asset: MediaAsset, blob: Blob): Promise<void> {
    const db = await this.getDB();
    const tx = db.transaction(['media', 'mediaBlobs'], 'readwrite');
    await tx.objectStore('mediaBlobs').put(blob, asset.id);
    await tx.objectStore('media').put(asset);
    await tx.done;
  }

  async listMedia(sessionId?: string): Promise<MediaAsset[]> {
    const db = await this.getDB();
    const all = sessionId
      ? await db.getAllFromIndex('media', 'by-session', sessionId)
      : await db.getAll('media');
    return all.sort((a, b) => a.createdAt - b.createdAt);
  }

  async getMediaBlob(id: string): Promise<Blob | undefined> {
    const db = await this.getDB();
    return db.get('mediaBlobs', id);
  }

  async deleteMedia(id: string): Promise<void> {
    const db = await this.getDB();
    const tx = db.transaction(['media', 'mediaBlobs'], 'readwrite');
    await tx.objectStore('media').delete(id);
    await tx.objectStore('mediaBlobs').delete(id);
    await tx.done;
  }

  async deleteAllMedia(): Promise<void> {
    const db = await this.getDB();
    const tx = db.transaction(['media', 'mediaBlobs'], 'readwrite');
    await tx.objectStore('media').clear();
    await tx.objectStore('mediaBlobs').clear();
    await tx.done;
  }

  async getInProgressSession(): Promise<WorkoutSession | undefined> {
    const db = await this.getDB();
    const all = await db.getAll('sessions');
    const inProgress = all
      .filter((s) => s.status === 'in_progress')
      .sort((a, b) => b.startedAt - a.startedAt);
    return inProgress[0];
  }

  async listSessions(limit?: number): Promise<WorkoutSession[]> {
    const db = await this.getDB();
    const all = await db.getAll('sessions');
    const sorted = all.sort((a, b) => b.startedAt - a.startedAt);
    return typeof limit === 'number' ? sorted.slice(0, limit) : sorted;
  }

  async getLastPerformance(exerciseId: string): Promise<SetLog[] | null> {
    const db = await this.getDB();
    const all = await db.getAll('sessions');
    const completed = all
      .filter((s) => s.status === 'completed')
      .sort((a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt));

    for (const session of completed) {
      const entry = session.exercises.find((e) => e.exerciseId === exerciseId);
      if (entry && entry.sets.length > 0) {
        const doneSets = entry.sets.filter((s) => s.done);
        return doneSets.length > 0 ? doneSets : entry.sets;
      }
    }
    return null;
  }

  async getLastNote(exerciseId: string): Promise<string | null> {
    const db = await this.getDB();
    const all = await db.getAll('sessions');
    const completed = all
      .filter((s) => s.status === 'completed')
      .sort((a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt));

    for (const session of completed) {
      const entry = session.exercises.find((e) => e.exerciseId === exerciseId);
      const trimmed = entry?.note?.trim();
      if (trimmed) return trimmed;
    }
    return null;
  }

  async getExerciseBest(exerciseId: string): Promise<ExerciseBest | null> {
    const db = await this.getDB();
    const all = await db.getAll('sessions');
    let found = false;
    let maxWeightKg = 0;
    let minAssistKg: number | null = null;
    let maxEstimated1RM = 0;
    let maxReps = 0;

    for (const session of all) {
      if (session.status !== 'completed') continue;
      for (const entry of session.exercises) {
        if (entry.exerciseId !== exerciseId) continue;
        for (const s of entry.sets) {
          if (!s.done || s.setType === 'warmup') continue;
          found = true;
          if (s.weightKg > maxWeightKg) maxWeightKg = s.weightKg;
          if (minAssistKg === null || s.weightKg < minAssistKg) {
            minAssistKg = s.weightKg;
          }
          if (s.reps > maxReps) maxReps = s.reps;
          if (s.weightKg > 0 && s.reps > 0) {
            const e1rm = s.weightKg * (1 + s.reps / 30);
            if (e1rm > maxEstimated1RM) maxEstimated1RM = e1rm;
          }
        }
      }
    }

    return found
      ? { maxWeightKg, minAssistKg, maxEstimated1RM, maxReps }
      : null;
  }

  async getExerciseHistory(
    exerciseId: string,
    limit = 5
  ): Promise<ExerciseHistoryEntry[]> {
    const db = await this.getDB();
    const all = await db.getAll('sessions');
    const completed = all
      .filter((s) => s.status === 'completed')
      .sort((a, b) => (b.finishedAt ?? b.startedAt) - (a.finishedAt ?? a.startedAt));

    const results: ExerciseHistoryEntry[] = [];
    for (const session of completed) {
      const entry = session.exercises.find((e) => e.exerciseId === exerciseId);
      if (!entry) continue;
      const doneSets = entry.sets.filter((s) => s.done);
      if (doneSets.length === 0) continue;
      results.push({
        date: session.date,
        sessionKey: session.sessionKey,
        title: session.title,
        loadType: entry.loadType,
        sets: doneSets,
        note: entry.note?.trim() || undefined,
      });
      if (results.length >= limit) break;
    }
    return results;
  }

  async listXPEvents(): Promise<XPEvent[]> {
    const db = await this.getDB();
    return db.getAll('xpEvents');
  }

  async addXPEvents(events: XPEvent[]): Promise<XPEvent[]> {
    const db = await this.getDB();
    const tx = db.transaction('xpEvents', 'readwrite');
    const added: XPEvent[] = [];
    for (const ev of events) {
      if (await tx.store.get(ev.id)) continue;
      await tx.store.put(ev);
      added.push(ev);
    }
    await tx.done;
    return added;
  }

  async listAchievements(): Promise<AchievementState[]> {
    const db = await this.getDB();
    return db.getAll('achievements');
  }

  async addAchievements(items: AchievementState[]): Promise<AchievementState[]> {
    const db = await this.getDB();
    const tx = db.transaction('achievements', 'readwrite');
    const added: AchievementState[] = [];
    for (const item of items) {
      if (await tx.store.get(item.id)) continue;
      await tx.store.put(item);
      added.push(item);
    }
    await tx.done;
    return added;
  }

  async exportAll(): Promise<BackupPayload> {
    const settings = await this.getSettings();
    const sessions = await this.listSessions();
    const xpEvents = await this.listXPEvents();
    const achievements = await this.listAchievements();
    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      settings,
      sessions,
      xpEvents,
      achievements,
    };
  }

  async importAll(data: unknown): Promise<void> {
    if (!data || typeof data !== 'object') {
      throw new Error('Invalid backup object');
    }
    const candidate = data as Partial<BackupPayload>;
    if (
      (candidate.version !== 1 && candidate.version !== 2) ||
      !candidate.settings ||
      typeof candidate.settings.startDate !== 'string' ||
      !Array.isArray(candidate.sessions)
    ) {
      throw new Error('Invalid backup schema');
    }

    for (const s of candidate.sessions) {
      if (
        !s ||
        typeof s.id !== 'string' ||
        typeof s.date !== 'string' ||
        typeof s.sessionKey !== 'string' ||
        (s.status !== 'in_progress' && s.status !== 'completed') ||
        !Array.isArray(s.exercises)
      ) {
        throw new Error('Invalid session record in backup');
      }
    }

    // A restored backup means an existing user: don't force the welcome flow again.
    const cleanSettings = normalizeSettings({
      ...candidate.settings,
      onboarded:
        candidate.settings.onboarded ?? candidate.sessions.length > 0,
    });

    // Old (version 1) backups have no XP data. The app rebuilds it from the
    // restored sessions on the next launch (see backfillProgression).
    const xpEvents = (Array.isArray(candidate.xpEvents) ? candidate.xpEvents : []).filter(
      (e): e is XPEvent =>
        !!e && typeof e.id === 'string' && typeof e.xp === 'number' && Number.isFinite(e.xp)
    );
    const achievements = (
      Array.isArray(candidate.achievements) ? candidate.achievements : []
    ).filter(
      (a): a is AchievementState =>
        !!a && typeof a.id === 'string' && typeof a.unlockedAt === 'number'
    );

    const db = await this.getDB();
    const tx = db.transaction(
      ['settings', 'sessions', 'xpEvents', 'achievements'],
      'readwrite'
    );
    await tx.objectStore('settings').clear();
    await tx.objectStore('settings').put(cleanSettings, SETTINGS_RECORD_KEY);
    await tx.objectStore('sessions').clear();
    for (const session of candidate.sessions) {
      await tx.objectStore('sessions').put(session);
    }
    await tx.objectStore('xpEvents').clear();
    for (const ev of xpEvents) await tx.objectStore('xpEvents').put(ev);
    await tx.objectStore('achievements').clear();
    for (const a of achievements) await tx.objectStore('achievements').put(a);
    await tx.done;
  }

  async clearAll(): Promise<void> {
    const db = await this.getDB();
    const tx = db.transaction(
      ['settings', 'sessions', 'xpEvents', 'achievements', 'media', 'mediaBlobs'],
      'readwrite'
    );
    await tx.objectStore('settings').clear();
    await tx.objectStore('sessions').clear();
    await tx.objectStore('xpEvents').clear();
    await tx.objectStore('achievements').clear();
    await tx.objectStore('media').clear();
    await tx.objectStore('mediaBlobs').clear();
    await tx.done;
  }
}

export const storage: StorageAdapter = new IndexedDBAdapter();