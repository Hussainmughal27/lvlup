/** Three bars that move while music plays. */
export function MusicBars({ on }: { on: boolean }) {
  return (
    <span className="flex h-4 items-end gap-[2px]" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-[3px] rounded-full bg-accent"
          style={{
            height: on ? '60%' : '35%',
            animation: on ? `music-bar 0.9s ease-in-out ${i * 0.18}s infinite alternate` : undefined,
            minHeight: 4,
          }}
        />
      ))}
    </span>
  );
}
