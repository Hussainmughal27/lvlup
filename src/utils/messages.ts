
import { LoadType, SetType, Tone, WeightUnit } from '../types/fitness';
import { messageClip } from './audio';
import hypeLinesData from '../data/hype-lines.json';

export type MessageKind = 'exerciseDone' | 'workoutDone' | 'restMotivation';

interface Pools {
  clean: string[];
  spicy: string[];
  hype?: string[];
}

// {exercise} / {session} = what they just finished.
const POOLS: Record<MessageKind, Pools> = {
  exerciseDone: {
    clean: [
      'Done. Your muscles are filing a complaint, and you\'re ignoring it. Respect.',
      'Another exercise cooked. Aura plus one hundred.',
      'Another one down. The weights never saw it coming.',
      'Nice. The old you would have skipped that. Not you.',
      'You showed up and did it. That\'s the whole game.',
      'Strong work. Tomorrow\'s soreness is just the receipt.',
      'That\'s how it\'s done. No excuses, no shortcuts, just reps.',
      'Still breathing, still lifting. Beautiful.',
    ],
    spicy: [
      'Damn, that was clean. Now go ruin the next one.',
      'Another exercise murdered. Your muscles hate you. Good.',
      'Weights are just overpriced paperweights until you destroy them. Nice work.',
      'Fear is temporary. Gains are f***ing forever. Good sh*t.',
      'Look at you, not quitting like everyone else. Beautiful bastard.',
      'Hell yeah. Pain is just weakness leaving, and it\'s taking its sweet time.',
      'Somewhere a skinny version of you just cried. Good f***ing riddance.',
    ],
    hype: [
      "Huss Huss. That's one down. Keep moving.",
      "No hesitation. The next rep is yours.",
      "Target cleared. Move to the next one.",
      "You came here to work. So work.",
      "One set complete. Stay locked in.",
      "Don't slow down now. You're building something.",
      "That's how it's done. Next.",
      "Huss Huss. Stay focused.",
      "The weight went up. Your level went up.",
      "No excuses. Just execution.",
      "Rep complete. Control the next one.",
      "You're not finished. Keep going.",
      "Another challenge cleared.",
      "Good. Now do it again.",
      "The burn is temporary. Finish the set.",
      "Huss Huss. You're still in the game.",
      "One more rep. Make it count.",
      "That's progress. Don't waste it.",
      "Set cleared. Next objective.",
      "Keep your form. Keep your focus.",
      "You handled that. What's next?",
      "No panic. Stay in control.",
      "Another rep added to the record.",
      "You're getting stronger. Keep proving it.",
      "Huss Huss. Lock back in.",
      "Don't let the last rep beat you.",
      "That's a clean finish.",
      "Objective complete. Move forward.",
      "Good effort. Now raise the standard.",
      "Huss Huss. Keep that same energy.",
      "That's another one handled.",
      "You're still standing. Keep working.",
      "That was solid. Do it cleaner next time.",
      "You're making progress. Stay consistent.",
      "That's what discipline looks like.",
      "Another objective complete.",
      "One step closer to the next level.",
      "Your effort is showing. Keep going.",
      "That set is officially cleared.",
      "You earned that progress.",
      "Strong finish. That's the standard.",
      "That's another win for today.",
    ],
  },

  workoutDone: {
    clean: ["That's a clean finish.", 'You earned that progress.'],
    spicy: ["Strong finish. That's the standard.", "That's another win for today."],
    hype: ['Workout complete. Mission accomplished.', 'Session cleared. Come back stronger.'],
  },

  restMotivation: {
    clean: [
      'Rest up. Your muscles are rebuilding right now.',
      'Stay locked in. The next set matters.',
      'Water. Breathe. Then get back under that bar.',
      'Every rep counts. Rest is part of the work.',
      'Recover, then go again a little harder.',
      'You\'re doing good. Don\'t let the pump fade.',
      'Almost time. Get your head in the game.',
    ],
    spicy: [
      'Rest now. Suffer later. That\'s the deal.',
      'Your muscles are begging for mercy. Hell no.',
      'Catch your breath, champ. The next set doesn\'t care how you feel.',
      'Pain is temporary. Regret is a bitch. Go get the set.',
      'Rest. Then absolutely sh*t on the next set.',
      'Almost time. Hell yeah, let\'s go.',
      'Sweat now, flex later, f***ing legend.',
    ],
    hype: [
      "Rest is over. Time to move.",
      "Stay sharp. The workout isn't over.",
      "You wanted results. This is the process.",
      "One more set between you and progress.",
      "You didn't come this far to stop here.",
      "Control the weight. Don't let it control you.",
      "Focus on the rep. Nothing else.",
      "Set finished. Breathe. Reset.",
      "No shortcuts in this game.",
      "Every rep has a purpose.",
      "Huss Huss. Don't lose focus.",
      "The hard part starts now.",
      "Keep pushing. You're closer than before.",
      "Don't rush it. Make every rep count.",
      "You can rest after you finish.",
      "Good. Keep that pace.",
      "Huss Huss. Finish what you started.",
      "Stay ready. Next exercise.",
      "The session is almost complete. Don't quit.",
      "No distractions. Just the next rep.",
      "Huss Huss. Final push.",
      "You showed up. Now finish strong.",
    ],
  },
};

export type InputFieldKind = 'weight' | 'reps' | 'seconds';

export const INPUT_LIMITS: Record<
  InputFieldKind,
  { softMax: number; max: number; unit: string }
> = {
  weight: { softMax: 250, max: 500, unit: 'kg' },
  reps: { softMax: 50, max: 100, unit: 'reps' },
  seconds: { softMax: 300, max: 600, unit: 's' },
};

type RoastTone = Exclude<Tone, 'hype'>;

const ROAST_POOLS: Record<RoastTone, string[]> = {
  spicy: ['Check the value of {val}.'],
  clean: [
    '{val} seems off. Double-check and enter accurate workout info.',
  ],
  off: [
    '{val} looks unusually high — please double-check and enter accurate numbers.',
  ],
};

export function pickInputRoast(
  kind: InputFieldKind,
  attemptedValue: number,
  tone: Tone,
  _name?: string,
  weightUnit: WeightUnit = 'kg'
): string | null {
  const base = INPUT_LIMITS[kind];
  const isLbs = kind === 'weight' && weightUnit === 'lbs';
  const softMax = isLbs ? 550 : base.softMax;
  const max = isLbs ? 1100 : base.max;
  const unit = kind === 'weight' ? weightUnit : base.unit;
  if (attemptedValue <= softMax) return null;

  const pool = ROAST_POOLS[tone === 'hype' ? 'clean' : tone];
  const idx = Math.floor(Math.random() * pool.length);
  const valLabel = `${attemptedValue} ${unit}`;
  const msg = pool[idx]
    .replace(/\{val\}/g, valLabel);

  if (attemptedValue > max) {
    return `${msg} (Capped at ${max} ${unit})`;
  }
  return msg;
}

const ZERO_ROAST_POOLS: Record<RoastTone, string[]> = {
  spicy: ['Enter a positive {unit} value.'],
  clean: [
    'Please enter at least 1 {unit} before starting or logging.',
  ],
  off: ['Enter at least 1 {unit} to continue.'],
};

export function pickZeroRoast(
  kind: InputFieldKind,
  tone: Tone,
  _name?: string
): string {
  const unit = kind === 'seconds' ? 'sec' : kind === 'weight' ? 'weight' : 'reps';
  const pool = ZERO_ROAST_POOLS[tone === 'hype' ? 'clean' : tone];
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx]
    .replace(/\{unit\}/g, unit);
}

const ONE_REP_POOLS: Record<RoastTone, string[]> = {
  spicy: ['One rep logged.'],
  clean: [
    'Single rep logged — unless it\'s a max attempt, aim higher next set!',
  ],
  off: ['Only 1 rep entered — aim higher unless testing a max.'],
};

const LOW_REP_LIGHT_POOLS: Record<RoastTone, string[]> = {
  spicy: ['{reps} reps logged.'],
  clean: [
    '{reps} reps feels light for this load — challenge yourself on the next set!',
  ],
  off: ['Low reps on a moderate weight — push closer to your rep target.'],
};

export function pickLowRepRoast(opts: {
  reps: number;
  weightKg: number;
  loadType: LoadType;
  setType?: SetType;
  tone: Tone;
  name?: string;
}): string | null {
  const { reps, weightKg, loadType, setType, tone } = opts;
  if (loadType === 'time' || setType === 'warmup' || reps <= 0 || reps > 6) {
    return null;
  }

  if (reps === 1) {
    const pool = ONE_REP_POOLS[tone === 'hype' ? 'clean' : tone];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // Heavy weight (60+ kg) at 2-4 reps or 40+ kg at 5-6 reps is valid strength work.
  if (loadType === 'weight') {
    if (reps <= 4 && weightKg >= 60) return null;
    if (reps >= 5 && weightKg >= 40) return null;
  }

  const pool = LOW_REP_LIGHT_POOLS[tone === 'hype' ? 'clean' : tone];
  return pool[Math.floor(Math.random() * pool.length)]
    .replace(/\{reps\}/g, String(reps));
}

const HYPE_PLAYED_KEY = 'lvlup_hype_played_v1';

function pickHypeMessage(kind: MessageKind): string | null {
  // Your own recorded hype voice: src/data/hype-lines.json (made by the hype matcher).
  const custom = (hypeLinesData as { text: string; clip: string }[]).map((l) => l.text);
  let all: string[];
  if (kind === 'workoutDone') {
    all = POOLS.workoutDone.hype ?? [];
  } else if (custom.length) {
    all = custom;
  } else {
    all = POOLS[kind].hype || [];
  }
  if (!all.length) return null;
  // Prefer lines that have a recorded voice, so the text is never silent.
  const voiced = all.filter((line) => messageClip(line));
  const pool = voiced.length ? voiced : all;

  let played: string[] = [];
  try {
    const stored = JSON.parse(localStorage.getItem(HYPE_PLAYED_KEY) || '[]');
    if (Array.isArray(stored)) {
      played = stored.filter((line): line is string => typeof line === 'string');
    }
  } catch {
    played = [];
  }

  // Never repeat a line until all lines of THIS kind were used, then start over.
  let available = pool.filter((line) => !played.includes(line));
  if (!available.length) {
    played = played.filter((line) => !pool.includes(line));
    available = pool;
  }

  const selected = available[Math.floor(Math.random() * available.length)];
  played.push(selected);

  try {
    localStorage.setItem(HYPE_PLAYED_KEY, JSON.stringify(played));
  } catch {
    // Continue if localStorage is unavailable.
  }

  return selected;
}

const lastIndex: Partial<Record<MessageKind, number>> = {};

export function pickMessage(
  kind: MessageKind,
  tone: Tone,
  vars: { name?: string; exercise?: string; session?: string }
): string | null {
  if (tone === 'off') return null;

  if (tone === 'hype') {
    const message = pickHypeMessage(kind);
    if (!message) return null;

    return message
      .replace(/\{exercise\}/g, vars.exercise ?? 'That exercise')
      .replace(/\{session\}/g, vars.session ?? 'Workout');
  }

  const pool = POOLS[kind][tone];
  let i = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && i === lastIndex[kind]) i = (i + 1) % pool.length;
  lastIndex[kind] = i;

  return pool[i]
    .replace(/\{exercise\}/g, vars.exercise ?? 'That exercise')
    .replace(/\{session\}/g, vars.session ?? 'Workout');
}
