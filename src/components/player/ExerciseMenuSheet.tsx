import React from 'react';
import { BookOpen, Camera, Disc, Film, History, NotebookPen, Repeat2, Trash2, X } from 'lucide-react';
import { t } from '../../i18n';

const REST_OPTIONS = [30, 45, 60, 90, 120, 150, 180, 240, 300];
const restText = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s}s`);

interface Props {
  name: string;
  restSeconds: number;
  hasForm: boolean;
  hasPlates: boolean;
  clipCount: number;
  canRemove: boolean;
  onClose: () => void;
  onForm: () => void;
  onHistory: () => void;
  onSwap: () => void;
  onNote: () => void;
  onPlates: () => void;
  onClips: () => void;
  onRecord: () => void;
  onRest: (seconds: number) => void;
  onRemove: () => void;
}

const Row: React.FC<{ icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean; hint?: string }> = ({
  icon,
  label,
  onClick,
  danger,
  hint,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] font-bold active:bg-elevated ${
      danger ? 'text-danger' : 'text-ink'
    }`}
  >
    <span className={danger ? 'text-danger' : 'text-muted'}>{icon}</span>
    <span className="flex-1">{label}</span>
    {hint && <span className="text-xs font-semibold text-muted">{hint}</span>}
  </button>
);

export const ExerciseMenuSheet: React.FC<Props> = ({
  name,
  restSeconds,
  hasForm,
  hasPlates,
  clipCount,
  canRemove,
  onClose,
  onForm,
  onHistory,
  onSwap,
  onNote,
  onPlates,
  onClips,
  onRecord,
  onRest,
  onRemove,
}) => (
  <div className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs" onClick={onClose}>
    <div
      role="dialog"
      aria-label={name}
      className="anim-sheet max-h-[88dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[20px] border-t border-line bg-surface p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line" />
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="truncate text-lg font-extrabold">{name}</h2>
        <button type="button" onClick={onClose} aria-label={t('player.close')} className="flex h-11 w-11 shrink-0 items-center justify-center liquid-ctl">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-2">
        {hasForm && <Row icon={<BookOpen className="h-5 w-5" />} label={t('player.formCues')} onClick={onForm} />}
        <Row icon={<History className="h-5 w-5" />} label={t('player.historyBtn')} onClick={onHistory} />
        <Row icon={<NotebookPen className="h-5 w-5" />} label={t('player.noteLabel')} onClick={onNote} />
        {hasPlates && <Row icon={<Disc className="h-5 w-5" />} label={t('player.plateCalcTitle')} onClick={onPlates} />}
        <Row icon={<Camera className="h-5 w-5" />} label="Record a set" onClick={onRecord} />
        {clipCount > 0 && <Row icon={<Film className="h-5 w-5" />} label="Clips" hint={String(clipCount)} onClick={onClips} />}
        <Row icon={<Repeat2 className="h-5 w-5" />} label={t('player.swapBtn')} onClick={onSwap} />
      </div>

      <div className="mt-3 px-1">
        <p className="text-[11px] font-bold tracking-wider text-muted uppercase">Rest timer</p>
        <div className="mt-2 grid grid-cols-5 gap-1.5">
          {REST_OPTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onRest(s)}
              aria-pressed={restSeconds === s}
              className={`min-h-11 rounded-lg border font-mono text-[13px] font-bold ${
                restSeconds === s ? 'border-accent bg-accent/15 text-accent' : 'border-line bg-bg text-muted'
              }`}
            >
              {restText(s)}
            </button>
          ))}
        </div>
      </div>

      {canRemove && (
        <div className="mt-3 border-t border-line pt-2">
          <Row icon={<Trash2 className="h-5 w-5" />} label="Remove exercise" danger onClick={onRemove} />
        </div>
      )}
    </div>
  </div>
);
