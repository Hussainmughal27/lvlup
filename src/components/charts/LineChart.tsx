import React, { useId } from 'react';

/** Smooth area line chart. Empty data draws a flat baseline. Pure SVG. */
export const LineChart: React.FC<{ points: { label: string; value: number }[]; height?: number }> = ({
  points,
  height = 140,
}) => {
  const id = useId();
  const W = 320;
  const H = height;
  const padX = 8;
  const padTop = 12;
  const padBottom = 22;
  const max = Math.max(1, ...points.map((p) => p.value));
  const n = points.length;
  const x = (i: number) => padX + (i * (W - padX * 2)) / Math.max(1, n - 1);
  const y = (v: number) => padTop + (1 - Math.max(0, v) / max) * (H - padTop - padBottom);
  const xy = points.map((p, i) => [x(i), y(p.value)] as const);
  // Catmull-Rom to cubic Bezier for a smooth curve
  const path = xy.reduce((d, [px, py], i) => {
    if (i === 0) return `M${px},${py}`;
    const [x0, y0] = xy[i - 2] ?? xy[i - 1];
    const [x1, y1] = xy[i - 1];
    const [x3, y3] = xy[i + 1] ?? [px, py];
    // A cubic stays inside its control points' bounds, including on zero-volume weeks.
    const boundY = (v: number) => Math.max(Math.min(y1, py), Math.min(Math.max(y1, py), v));
    const c1x = x1 + (px - x0) / 6;
    const c1y = boundY(y1 + (py - y0) / 6);
    const c2x = px - (x3 - x1) / 6;
    const c2y = boundY(py - (y3 - y1) / 6);
    return `${d} C${c1x},${c1y} ${c2x},${c2y} ${px},${py}`;
  }, '');
  const last = xy[xy.length - 1];
  const area = `${path} L${last[0]},${H - padBottom} L${xy[0][0]},${H - padBottom} Z`;
  const labelEvery = Math.ceil(n / 5);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label="Weekly training volume">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-accent)" stopOpacity="0.28" />
          <stop offset="1" stopColor="var(--color-accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((k) => (
        <line key={k} x1={padX} x2={W - padX} y1={y(max * k)} y2={y(max * k)} stroke="var(--color-line)" strokeWidth="1" strokeDasharray={k === 0 ? undefined : '2 4'} />
      ))}
      <path d={area} fill={`url(#${id})`} className="fade-area" />
      <path d={path} pathLength={1} fill="none" stroke="var(--color-accent)" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="draw-line" />
      {points.some((p) => p.value > 0) && (
        <g className="dot-in">
          <circle cx={last[0]} cy={last[1]} r="6" fill="var(--color-accent)" fillOpacity="0.25" />
          <circle cx={last[0]} cy={last[1]} r="3.5" fill="var(--color-accent)" />
        </g>
      )}
      {points.map((p, i) =>
        i % labelEvery === 0 || i === n - 1 ? (
          <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fontSize="10" fill="var(--color-muted)" style={{ fontFamily: 'var(--font-body)' }}>
            {p.label}
          </text>
        ) : null,
      )}
    </svg>
  );
};
