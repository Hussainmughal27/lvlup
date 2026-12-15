import React, { useState } from 'react';
import { ExploreRoutines } from '../components/ExploreRoutines';
import { Exercises } from './Exercises';
import { Plan } from './Plan';
import { Exercise, Routine, UserSettings } from '../types/fitness';
import { navigate } from '../router';

export type Segment = 'program' | 'explore' | 'exercises';

const LABELS: Record<Segment, string> = { program: 'Workout', explore: 'Routines', exercises: 'Exercises' };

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

/** The Explore tab: your workout program, ready made routines, and the exercise library by muscle. */
export const Train: React.FC<TrainProps> = ({
  settings,
  onSelectExercise,
  onStartRoutine,
  onUpdateSettings,
  onUseAsProgram,
}) => {
  const segments: Segment[] = ['program', 'explore', 'exercises'];
  const [segment, setSegment] = useState<Segment>(
    segments.includes(lastSegment) ? lastSegment : segments[0],
  );
  const pick = (s: Segment) => {
    lastSegment = s;
    setSegment(s);
  };

  return (
    <div className="space-y-4 px-4 pt-5 pb-28">
      <h1 className="title">Explore</h1>

      {segments.length > 1 && (
      <div className="grid grid-cols-3 border-b border-line" role="tablist">
        {segments.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={segment === id}
            onClick={() => pick(id)}
            className={`relative min-h-11 text-sm font-bold transition-colors ${
              segment === id ? 'text-ink' : 'text-muted'
            }`}
          >
            {LABELS[id]}
            {segment === id && <span className="absolute inset-x-6 -bottom-px h-0.5 rounded-full bg-accent" />}
          </button>
        ))}
      </div>
      )}

      <div key={segment} className="anim-page">
        {segment === 'program' && (
          <Plan
            settings={settings}
            onSelectExercise={onSelectExercise}
            onUpdateProgram={(program) => onUpdateSettings({ program })}
            onChangeProgram={() => {
              setTrainSegment('explore');
              navigate('/explore');
            }}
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
