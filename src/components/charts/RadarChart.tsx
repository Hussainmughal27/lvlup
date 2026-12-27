import React from 'react';

/** Six-axis radar. Values are percentages (0-100). Pure SVG, colours from theme tokens. */
export const RadarChart: React.FC<{ data: { label: string; pct: number }[] }> = ({ data }) => {
  const size = 240;
  const c = size / 2;
  const R = 78;
  const n = data.length;
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i: number, r: number) => [c + r * Math.cos(angle(i)), c + r * Math.sin(angle(i))] as const;
  const max = Math.max(30, ...data.map((d) => d.pct));
  const poly = (r: number) => data.map((_, i) => pt(i, r).join(',')).join(' ');
  const shape = data.map((d, i) => pt(i, (d.pct / max) * R).join(',')).join(' ');
  const has = data.some((d) => d.pct > 0);
  return (
    <svg viewBox={`-60 0 ${size + 120} ${size}`} className="mx-auto block w-full max-w-[360px]" role="img" aria-label="Muscle group distribution">
      {[0.33, 0.66, 1].map((k) => (
        <polygon key={k} points={poly(R * k)} fill="none" stroke="var(--color-line)" strokeWidth="1" />
      ))}
      {data.map((_, i) => {
        const [x, y] = pt(i, R);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="var(--color-line)" strokeWidth="1" />;
      })}
      {has && (
        <g className="radar-in" style={{ transformOrigin: `${c}px ${c}px` }}>
        <polygon
          points={shape}
          fill="var(--color-accent)"
          fillOpacity="0.22"
          stroke="var(--color-accent)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {data.map((d, i) => {
          const [x, y] = pt(i, (d.pct / max) * R);
          return <circle key={i} cx={x} cy={y} r="3" fill="var(--color-accent)" />;
        })}
        </g>
      )}
      {data.map((d, i) => {
        const [x, y] = pt(i, R + 25);
        return (
          <text
            key={d.label}
            x={x}
            y={d.pct > 0 ? y - 7 : y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="14"
            fontWeight="600"
            fill={d.pct ? 'var(--color-ink)' : 'var(--color-muted)'}
            style={{ fontFamily: 'var(--font-body)' }}
          >
            {d.label}
            {d.pct > 0 && <tspan x={x} dy="16" fill="var(--color-accent)">{d.pct}%</tspan>}
          </text>
        );
      })}
    </svg>
  );
};
