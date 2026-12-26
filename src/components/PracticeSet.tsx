import { useState } from 'react';
import { Check } from 'lucide-react';
import { Sheet } from './ui/Sheet';
import { Button } from './ui/Button';

// A disposable input exercise. No session, persistence or reward callbacks.
export function PracticeSet({ onClose, onContinue }: { onClose: () => void; onContinue: () => void }) {
  const [reps, setReps] = useState('');
  const [done, setDone] = useState(false);
  return (
    <Sheet label="Practice set" onClose={onClose}>
      <h2 className="title">Practice set</h2>
      <p className="mt-2 text-sm text-muted">Enter a number of repetitions, then tap the check mark. No exercise needed.</p>
      <div className="my-5 grid grid-cols-[1fr_2fr_48px] items-center gap-2 border-y border-line py-3 text-center">
        <span className="text-sm font-semibold">Set 1</span>
        <input type="text" aria-label="Practice reps" placeholder="Reps" inputMode="numeric" maxLength={3}
          disabled={done} value={reps} onChange={event => setReps(event.target.value.replace(/\D/g, ''))}
          className="h-12 min-w-0 rounded-xl bg-elevated text-center text-lg font-bold" />
        <button aria-label="Complete practice set" aria-pressed={done} disabled={!Number(reps)}
          className="grid size-12 place-items-center rounded-xl bg-signal text-signal-ink disabled:opacity-40"
          onClick={() => setDone(!done)}><Check /></button>
      </div>
      <p role="status" className="mb-4 text-sm">{done ? 'Set complete. Nothing was saved.' : 'Practice won’t affect your history, XP or records.'}</p>
      <Button full onClick={onContinue}>Continue to setup</Button>
      <button className="mt-2 min-h-11 w-full text-sm font-semibold" onClick={onClose}>Back</button>
    </Sheet>
  );
}
