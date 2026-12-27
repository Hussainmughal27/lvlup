import React, { useEffect, useState } from 'react';
import { BookOpen, Pause, Play } from 'lucide-react';
import { t } from '../i18n';

interface ExerciseAnimationProps {
  frames: string[];
  alt: string;
  /** 'full' = 4:3 card with tap-to-pause, 'thumb' = small square */
  variant?: 'full' | 'thumb';
}

const FRAME_MS = 900;
/** Rendered 3D stills are photos: no white card, contrast change or dark-mode invert. */
const isPhoto = (src: string) => src.endsWith('.jpg');

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

const Placeholder: React.FC<{ variant: 'full' | 'thumb' }> = ({ variant }) =>
  variant === 'thumb' ? (
    <span className="flex h-full w-full items-center justify-center rounded-xl bg-bg">
      <BookOpen aria-hidden className="h-5 w-5 text-muted" />
    </span>
  ) : (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-bg px-4 py-3">
      <BookOpen aria-hidden className="h-5 w-5 shrink-0 text-accent" />
      <p className="text-sm font-medium text-ink">{t('exercises.noMedia')}</p>
    </div>
  );

/** Library and routine previews stay still, even when the guide can animate. */
export const ExerciseThumbnail: React.FC<{ src?: string }> = ({ src }) => {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (!src || src === failedSrc) return <Placeholder variant="thumb" />;
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={isPhoto(src) ? 'h-full w-full object-cover' : 'h-full w-full bg-white object-contain p-1 exercise-thumb'}
    />
  );
};

export const ExerciseAnimation: React.FC<ExerciseAnimationProps> = ({
  frames,
  alt,
  variant = 'full',
}) => {
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [failed, setFailed] = useState(false);

  const count = frames.length;
  const animated = count > 1 && playing && !failed;

  useEffect(() => {
    if (!animated) return;
    const id = window.setInterval(() => {
      setFrameIdx((i) => (i + 1) % count);
    }, FRAME_MS);
    return () => window.clearInterval(id);
  }, [animated, count]);

  if (count === 0 || failed) return <Placeholder variant={variant} />;

  // All frames stay mounted (stacked) so they are preloaded and never flicker.
  const images = (
    <>
      {frames.map((src, i) => (
        <img
          key={src}
          src={src}
          alt={i === 0 ? alt : ''}
          aria-hidden={i === 0 ? undefined : true}
          loading="lazy"
          draggable={false}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full ${isPhoto(src) ? 'object-cover' : `bg-white object-contain p-1 ${variant === 'thumb' ? 'exercise-thumb' : '[[data-theme=dark]_&]:invert'}`} motion-safe:transition-opacity motion-safe:duration-200 ${
            i === frameIdx ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
    </>
  );

  if (variant === 'thumb') {
    return (
      <div className="relative h-full w-full overflow-hidden rounded-xl bg-bg">
        {images}
      </div>
    );
  }

  const boxClass =
    'relative block aspect-[4/3] w-full overflow-hidden rounded-2xl border border-line bg-bg';

  if (count === 1) {
    return <div className={boxClass}>{images}</div>;
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying((p) => !p)}
      aria-label={playing ? t('exercises.tapToPause') : t('exercises.tapToPlay')}
      className={`${boxClass} focus-visible:outline-2 focus-visible:outline-accent`}
    >
      {images}
      <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2 py-1 text-xs font-semibold text-white">
        {playing ? (
          <Pause className="h-3 w-3" />
        ) : (
          <Play className="h-3 w-3 fill-current" />
        )}
        {playing ? t('exercises.tapToPause') : t('exercises.tapToPlay')}
      </span>
    </button>
  );
};

/** Looping 3D demonstration. Loaded only when a guide is opened; the still stays if it cannot play. */
export const ExerciseVideo: React.FC<{ src: string; poster?: string; alt: string }> = ({ src, poster, alt }) => {
  const video = React.useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => {
    const el = video.current;
    if (!el) return;
    if (el.paused) void el.play().catch(() => {});
    else el.pause();
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`${alt}: ${playing ? t('exercises.tapToPause') : t('exercises.tapToPlay')}`}
      className="relative flex h-80 w-full justify-center overflow-hidden rounded-2xl bg-[#111a2b] focus-visible:outline-2 focus-visible:outline-accent"
    >
      <video
        ref={video}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        autoPlay={!prefersReducedMotion()}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="h-full object-contain"
      />
      <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2 py-1 text-xs font-semibold text-white">
        {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3 fill-current" />}
        {playing ? t('exercises.tapToPause') : t('exercises.tapToPlay')}
      </span>
    </button>
  );
};
