import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Portal } from '../ui/Portal';
import { storage } from '../../storage';
import { MediaAsset } from '../../types/fitness';
import { formatBytes, formatClipTime } from '../../utils/media';

interface ClipsSheetProps {
  title: string;
  clips: MediaAsset[];
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}

const ClipItem: React.FC<{
  clip: MediaAsset;
  onDelete: (id: string) => Promise<void>;
}> = ({ clip, onDelete }) => {
  const [url, setUrl] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let revoke: string | null = null;
    let cancelled = false;
    storage
      .getMediaBlob(clip.id)
      .then((blob) => {
        if (cancelled) return;
        if (!blob) {
          setMissing(true);
          return;
        }
        revoke = URL.createObjectURL(blob);
        setUrl(revoke);
      })
      .catch(() => !cancelled && setMissing(true));
    return () => {
      cancelled = true;
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [clip.id]);

  return (
    <div className="space-y-2 rounded-2xl border border-line bg-bg p-3">
      <div className="overflow-hidden rounded-xl bg-black">
        {missing ? (
          <p className="p-6 text-center text-xs text-muted">This file is no longer on the device.</p>
        ) : url ? (
          clip.kind === 'video' ? (
            <video src={url} controls playsInline preload="metadata" className="max-h-72 w-full" />
          ) : (
            <img src={url} alt="Workout" className="max-h-72 w-full object-contain" />
          )
        ) : (
          <p className="p-6 text-center text-xs text-muted">Loading...</p>
        )}
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-xs font-semibold text-muted">
          {clip.setIndex === null ? 'Whole exercise' : `Set ${clip.setIndex + 1}`}
          {clip.kind === 'video' && clip.durationMs > 0 ? ` · ${formatClipTime(clip.durationMs)}` : ''}
          {` · ${formatBytes(clip.sizeBytes)}`}
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            if (!confirm) {
              setConfirm(true);
              return;
            }
            setBusy(true);
            try {
              await onDelete(clip.id);
            } catch {
              setBusy(false);
              setConfirm(false);
            }
          }}
          className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold disabled:opacity-50 ${
            confirm ? 'border-danger bg-danger/10 text-danger' : 'border-line text-muted'
          }`}
        >
          {confirm ? 'Tap again to delete' : 'Delete'}
        </button>
      </div>
    </div>
  );
};

export const ClipsSheet: React.FC<ClipsSheetProps> = ({ title, clips, onDelete, onClose }) => (
  <Portal>
  <div
    className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
    onClick={onClose}
  >
    <div
      className="anim-sheet flex max-h-[88dvh] w-full max-w-[480px] flex-col rounded-t-[20px] border-t border-line bg-surface p-5 pb-[max(2rem,env(safe-area-inset-bottom))]"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-line" />
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 truncate text-xl font-extrabold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-line bg-bg"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="mt-4 space-y-3 overflow-y-auto">
        {clips.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">No clips for this exercise yet.</p>
        ) : (
          clips.map((c) => <ClipItem key={c.id} clip={c} onDelete={onDelete} />)
        )}
      </div>
    </div>
  </div>
  </Portal>
);
