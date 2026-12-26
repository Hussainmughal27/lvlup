import React from 'react';

const LEVEL = ['var(--color-elevated)', 'color-mix(in srgb, var(--color-accent) 28%, var(--color-elevated))', 'color-mix(in srgb, var(--color-accent) 50%, var(--color-elevated))', 'color-mix(in srgb, var(--color-accent) 75%, var(--color-elevated))', 'var(--color-accent)'];

/** Training heatmap: one column per week, Monday at the top. */
export const Heatmap: React.FC<{ cols: { iso: string; sets: number; level: 0 | 1 | 2 | 3 | 4; future: boolean }[][] }> = ({ cols }) => (
  <div
    className="grid gap-[3px]"
    style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))` }}
    role="img"
    aria-label="Training heatmap"
  >
    {cols.map((col, ci) => (
      <div key={ci} className="anim-fade grid gap-[3px]" style={{ animationDelay: `${ci * 30}ms`, animationFillMode: 'backwards' }}>
        {col.map((d) => (
          <span
            key={d.iso}
            title={`${d.iso}: ${d.sets} ${d.sets === 1 ? 'set' : 'sets'}`}
            className="aspect-square rounded-[3px]"
            style={{ background: LEVEL[d.level], opacity: d.future ? 0.35 : 1 }}
          />
        ))}
      </div>
    ))}
  </div>
);
