import type { ProductivityPoint } from '@/types';
import './ProductivityChart.css';

interface ProductivityChartProps {
  points: ProductivityPoint[];
  /** Подсказка для подгонки оси X: для месяца показываем каждый 5-й день */
  period?: 'week' | 'month' | 'two_weeks';
}

/** Палитра как у шкалы прогресса привычки (HabitCard). */
const CHART_GRADIENT_STOPS: { t: number; r: number; g: number; b: number }[] = [
  { t: 0, r: 0, g: 212, b: 255 },   // #00d4ff
  { t: 0.55, r: 0, g: 232, b: 176 }, // #00e8b0
  { t: 1, r: 80, g: 232, b: 168 },   // #50e8a8
];

function chartColorAt(t: number): string {
  const clamped = Math.min(1, Math.max(0, t));
  let i = 0;
  while (i < CHART_GRADIENT_STOPS.length - 1 && CHART_GRADIENT_STOPS[i + 1].t < clamped) i++;
  const a = CHART_GRADIENT_STOPS[i];
  const b = CHART_GRADIENT_STOPS[Math.min(i + 1, CHART_GRADIENT_STOPS.length - 1)];
  const span = b.t - a.t || 1;
  const u = (clamped - a.t) / span;
  const r = Math.round(a.r + (b.r - a.r) * u);
  const g = Math.round(a.g + (b.g - a.g) * u);
  const bl = Math.round(a.b + (b.b - a.b) * u);
  return `rgb(${r}, ${g}, ${bl})`;
}

/** Плавная кривая через точки (Catmull-Rom → cubic Bezier). */
function smoothLinePath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  if (pts.length === 2) {
    return `M ${pts[0].x} ${pts[0].y} L ${pts[1].x} ${pts[1].y}`;
  }

  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

/**
 * График продуктивности в палитре прогресс-бара привычки:
 * плавная округлая линия, мягкий градиент cyan → teal → mint.
 */
export function ProductivityChart({ points, period }: ProductivityChartProps) {
  if (points.length === 0) {
    return <p className="chart-empty">Нет данных за период</p>;
  }

  // ViewBox 360x180 → растягивается под ширину контейнера, высота сохраняет
  // пропорции (CSS height: auto), читаемо на любом экране.
  const VW = 360;
  const VH = 180;
  const padL = 22;
  const padR = 10;
  const padT = 10;
  const padB = 22;
  const chartW = VW - padL - padR;
  const chartH = VH - padT - padB;

  const minScore = 1;
  const maxScore = 10;

  const xAt = (i: number) => padL + (i / Math.max(points.length - 1, 1)) * chartW;
  const yAt = (score: number) =>
    padT + chartH - ((score - minScore) / (maxScore - minScore)) * chartH;

  const scored = points
    .map((p, i) => (p.score != null ? { i, x: xAt(i), y: yAt(p.score), p } : null))
    .filter((v): v is NonNullable<typeof v> => v != null);

  const linePath = smoothLinePath(scored.map((s) => ({ x: s.x, y: s.y })));
  const lastScoredIndex = scored.length - 1;

  // Метки оси X: для недели — каждый день, для месяца — каждый ~5-й
  const isMonth = period === 'month' || points.length > 14;
  const showXEvery = isMonth ? Math.max(1, Math.ceil(points.length / 6)) : 1;

  // Y-метки чисел: 2, 5, 8 (лаконично).
  const yNumLabels = [2, 5, 8];
  // Минорная сетка по Y: каждая единица 1..10 → 10 тонких линий.
  const yMinor = Array.from({ length: 10 }, (_, i) => i + 1);

  // Вертикальная сетка: для недели — каждый день, для месяца — каждый день
  // (получается 7..31 линия), линии очень тонкие, шаг = 1 точка.
  const vGridCount = Math.max(points.length - 1, 1);
  const vGridXs = Array.from(
    { length: vGridCount + 1 },
    (_, i) => padL + (i / vGridCount) * chartW,
  );

  return (
    <div className="chart-wrap">
      <svg
        viewBox={`0 0 ${VW} ${VH}`}
        className="chart-svg"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="График продуктивности"
      >
        <defs>
          <linearGradient id="chartLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00d4ff" />
            <stop offset="55%" stopColor="#00e8b0" />
            <stop offset="100%" stopColor="#50e8a8" />
          </linearGradient>
          <filter id="chartLineGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Сетка — горизонтальная (мелкая, по каждой единице) */}
        <g className="chart-grid-group">
          {yMinor.map((v) => (
            <line
              key={`h-${v}`}
              x1={padL}
              y1={yAt(v)}
              x2={VW - padR}
              y2={yAt(v)}
              className={yNumLabels.includes(v) ? 'chart-grid chart-grid--major' : 'chart-grid'}
            />
          ))}
          {vGridXs.map((x, i) => (
            <line
              key={`v-${i}`}
              x1={x}
              y1={padT}
              x2={x}
              y2={VH - padB}
              className={i % 5 === 0 ? 'chart-grid chart-grid--major' : 'chart-grid'}
            />
          ))}
        </g>

        {/* Y-метки (только числа) */}
        {yNumLabels.map((v) => (
          <text key={`yt-${v}`} x={padL - 4} y={yAt(v) + 3} className="chart-y-num" textAnchor="end">
            {v}
          </text>
        ))}

        {/* Линия графика — плавная кривая */}
        {scored.length > 1 && (
          <>
            <path d={linePath} className="chart-line chart-line--underglow" fill="none" />
            <path d={linePath} className="chart-line" fill="none" filter="url(#chartLineGlow)" />
          </>
        )}

        {/* Точки и метки X */}
        {points.map((p, i) => {
          const x = xAt(i);
          const day = new Date(p.date).getDate();
          const showLabel = i % showXEvery === 0 || i === points.length - 1 || p.is_today;

          return (
            <g key={p.date}>
              {p.score != null && (() => {
                const scoredIdx = scored.findIndex((s) => s.i === i);
                const t = lastScoredIndex > 0 && scoredIdx >= 0
                  ? scoredIdx / lastScoredIndex
                  : i / Math.max(points.length - 1, 1);
                return (
                  <circle
                    cx={x}
                    cy={yAt(p.score)}
                    r={p.is_today ? 4.5 : 3.5}
                    className={p.is_today ? 'chart-dot chart-dot--today' : 'chart-dot'}
                    fill={chartColorAt(t)}
                  />
                );
              })()}
              {showLabel && (
                <text x={x} y={VH - 6} className="chart-x-label" textAnchor="middle">
                  {day}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
