import { letters, mark } from '../config/brand';

export interface ShareCardData {
  title: string;
  dateLabel: string;
  sets: string;
  volume: string;
  duration: string;
  lines: { name: string; best: string }[]; // the lines shown, already limited
  more: number; // exercises not shown
  accent: string;
  accentInk: string;
}

const W = 1080;
const H = 1350;
const PAD = 72;
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Cuts text with an ellipsis until it fits the width. */
function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxWidth) s = s.slice(0, -1);
  return `${s.trimEnd()}…`;
}

/** Splits a title over at most two lines. */
function wrapTwo(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width <= maxWidth || !cur) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > 2) {
    const rest = lines.slice(1).join(' ');
    return [lines[0], fit(ctx, rest, maxWidth)];
  }
  return lines.map((l) => fit(ctx, l, maxWidth));
}

export function drawShareCard(canvas: HTMLCanvasElement, d: ShareCardData): void {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');

  // Background: near black with one soft glow of the accent colour at the top.
  ctx.fillStyle = '#0a0a0b';
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.5, -120, 40, W * 0.5, -120, 980);
  glow.addColorStop(0, `${d.accent}38`);
  glow.addColorStop(1, `${d.accent}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.textBaseline = 'alphabetic';

  // Top row: brand and date.
  ctx.textAlign = 'left';
  ctx.save();
  ctx.translate(PAD, 88);
  ctx.scale(0.5, 0.5);
  ctx.fillStyle = '#FFB339';
  ctx.fill(new Path2D(mark));
  ctx.translate(182, 4);
  ctx.scale(0.95, 0.95);
  ctx.fillStyle = '#FAFAF8';
  for (const { x, path } of letters) {
    ctx.save();
    ctx.translate(x, 0);
    ctx.fill(new Path2D(path), 'evenodd');
    ctx.restore();
  }
  ctx.restore();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9a9aa3';
  ctx.font = `600 32px ${FONT}`;
  ctx.fillText(d.dateLabel, W - PAD, 128);

  // Badge.
  ctx.textAlign = 'left';
  ctx.font = `900 26px ${FONT}`;
  const badge = 'WORKOUT COMPLETE';
  const bw = ctx.measureText(badge).width + 56;
  ctx.fillStyle = d.accent;
  roundRect(ctx, PAD, 230, bw, 58, 29);
  ctx.fill();
  ctx.fillStyle = d.accentInk;
  ctx.fillText(badge, PAD + 28, 269);

  // Title.
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 82px ${FONT}`;
  const titleLines = wrapTwo(ctx, d.title, W - PAD * 2);
  let y = 398;
  for (const line of titleLines) {
    ctx.fillText(line, PAD, y);
    y += 94;
  }

  // Three numbers.
  const statTop = y - 6;
  const gap = 24;
  const boxW = (W - PAD * 2 - gap * 2) / 3;
  const boxH = 188;
  const stats: [string, string][] = [
    ['SETS', d.sets],
    ['VOLUME', d.volume],
    ['TIME', d.duration],
  ];
  stats.forEach(([label, value], i) => {
    const x = PAD + i * (boxW + gap);
    ctx.fillStyle = '#17171b';
    roundRect(ctx, x, statTop, boxW, boxH, 32);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9a9aa3';
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText(label, x + 30, statTop + 56);
    ctx.fillStyle = i === 1 ? d.accent : '#ffffff';
    let size = 56;
    ctx.font = `900 ${size}px ${FONT}`;
    while (ctx.measureText(value).width > boxW - 60 && size > 30) {
      size -= 2;
      ctx.font = `900 ${size}px ${FONT}`;
    }
    ctx.fillText(value, x + 30, statTop + 142);
  });

  // Exercises.
  const labelY = statTop + boxH + 82;
  ctx.fillStyle = '#9a9aa3';
  ctx.font = `800 26px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('EXERCISES', PAD, labelY);
  const rowH = 78;
  const innerW = W - PAD * 2;
  let rowTop = labelY + 26;
  d.lines.forEach((line) => {
    ctx.strokeStyle = '#26262c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PAD, rowTop);
    ctx.lineTo(W - PAD, rowTop);
    ctx.stroke();

    const base = rowTop + 52;
    ctx.textAlign = 'right';
    ctx.fillStyle = d.accent;
    ctx.font = `800 32px ${FONT}`;
    const bestFit = fit(ctx, line.best, innerW * 0.42);
    const bestW = ctx.measureText(bestFit).width;
    ctx.fillText(bestFit, W - PAD, base);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 34px ${FONT}`;
    ctx.fillText(fit(ctx, line.name, innerW - bestW - 32), PAD, base);
    rowTop += rowH;
  });
  if (d.more > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9a9aa3';
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText(`+ ${d.more} more`, PAD, rowTop + 46);
  }
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not make the picture'))), 'image/png'),
  );
}
