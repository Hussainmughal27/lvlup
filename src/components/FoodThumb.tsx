import { useState } from 'react';
import { Utensils } from 'lucide-react';
import { foodPhoto } from '../data/foodPhotos';

export function FoodThumb({ name, custom = false }: { name: string; custom?: boolean }) {
  const [failed, setFailed] = useState<string>();
  const src = custom ? null : foodPhoto(name);
  return (
    <span aria-hidden className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-elevated text-muted">
      {src && src !== failed ? (
        <img src={src} alt="" width={56} height={56} loading="lazy" decoding="async"
          className="size-full object-cover" onError={() => setFailed(src)} />
      ) : <Utensils size={21} strokeWidth={1.7} />}
    </span>
  );
}
