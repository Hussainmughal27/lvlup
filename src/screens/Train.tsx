import React, { useState } from 'react';
import { ExploreRoutines } from '../components/ExploreRoutines';
import { Exercises } from './Exercises';
import { Plan } from './Plan';
import { Exercise, Routine, UserSettings } from '../types/fitness';

export type Segment = 'program' | 'explore' | 'exercises';

const SEGMENTS: { id: Segment; label: string }[] = [
  { id: 'program', label: 'Program' },
  { id: 'explore', label: 'Explore' },
  { id: 'exercises', label: 'Exercises' },
];

// Remembered while the app is open, so coming back lands where you left.
let lastSegment: Segment = 'program';

/** Lets a Home shortcut open the Workout tab on a given segment. */
export function setTrainSegment(s: Segment): void {
  lastSegment = s;
}

interface TrainProps {
  settings: UserSettings;
  onSelectExercise: (exercise: Exercise) => void;
  onStartRoutine: (routine: Routine, dayIndex: number) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onUseAsProgram: (routine: Routine) => void;
}

/** The Workout tab: your program, ready made routines, and the exercise library. */
export const Train: React.FC<TrainProps> = ({
  settings,
  onSelectExercise,
  onStartRoutine,
  onUpdateSettings,
  onUseAsProgram,
}) => {
  const [segment, setSegment] = useState<Segment>(lastSegment);
  const pick = (s: Segment) => {
    lastSegment = s;
    setSegment(s);
  };

  return (
    <div className="space-y-4 px-4 pt-5 pb-28">
      <h1 className="title">Workout</h1>

      <div className="grid grid-cols-3 border-b border-line" role="tablist">
        {SEGMENTS.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={segment === s.id}
            onClick={() => pick(s.id)}
            className={`relative min-h-11 text-sm font-bold transition-colors ${
              segment === s.id ? 'text-ink' : 'text-muted'
            }`}
          >
            {s.label}
            {segment === s.id && <span className="absolute inset-x-4 -bottom-px h-0.5 rounded-full bg-accent" />}
          </button>
        ))}
      </div>

      <div key={segment} className="anim-page">
        {segment === 'program' && (
          <Plan
            settings={settings}
            onSelectExercise={onSelectExercise}
            onUpdateProgram={(program) => onUpdateSettings({ program })}
            onChangeProgram={() => pick('explore')}
            embedded
          />
        )}
        {segment === 'explore' && (
          <ExploreRoutines
            goal={settings.goal}
            customRoutines={settings.customRoutines}
            onChangeCustom={(list) => onUpdateSettings({ customRoutines: list })}
            onUseAsProgram={onUseAsProgram}
            sex={settings.sex}
            experience={settings.experience}
            restSeconds={settings.restSeconds}
            unavailable={settings.unavailableExercises}
            onStart={onStartRoutine}
          />
        )}
        {segment === 'exercises' && (
          <Exercises
            onSelectExercise={onSelectExercise}
            unavailable={settings.unavailableExercises}
            embedded
          />
        )}
      </div>
    </div>
  );
};
