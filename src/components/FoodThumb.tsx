import React from 'react';
import { foodPhoto } from '../data/foodPhotos';

/** A food's photo, or its emoji on a plain tile when there is no photo yet. */
export const FoodThumb: React.FC<{ name: string; emoji: string }> = ({ name, emoji }) => {
  const src = foodPhoto(name);
  return src ? (
    <img src={src} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
  ) : (
    <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-elevated text-2xl">
      {emoji}
    </span>
  );
};
