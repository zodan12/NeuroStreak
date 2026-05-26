import type { ProductivityPoint } from '@/types';
import './ProductivityChart.css';

const Y_LABELS: { value: number; label: string }[] = [
  { value: 9, label: 'Высокий' },
  { value: 7, label: 'Выше среднего' },
  { value: 5, label: 'Средний' },
  { value: 3, label: 'Ниже среднего' },
  { value: 1, label: 'Низкий' },
];

interface ProductivityChartProps {
  points: ProductivityPoint[];
}

export function ProductivityChart({ points }: ProductivityChartProps) {
  if (points.length === 0) {
    return <p className="chart-empty">Нет данных за период</p>;
  }

  const width = 320;
  const height = 200;
  const padL = 72;
  const padR = 12;
  const padT = 12;
  const padB = 28;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const minScore = 1;
  const maxScore = 10;

  const xAt = (i: number) => padL + (i / Math.max(points.length - 1, 1)) * chartW;
  const yAt = (score: number) =>
    padT + chartH - ((score - minScore) / (maxScore - minScore)) * chartH;

  const scored = points
    .map((p, i) => (p.score != null ? { i, x: xAt(i), y: yAt(p.score), p } : null))
    .filter((v): v is NonNullable<typeof v> => v != null);

  const linePath = scored.map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${s.x} ${s.y}`).join(' ');

  const showEvery = points.length > 14 ? Math.ceil(points.length / 7) : points.length > 7 ? 2 : 1;

  return (
    <div className="chart-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        role="img"
        aria-label="График продуктивности"
      >
        <defs>
          <linearGradient id="chartLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff9500" />
            <stop offset="50%" stopColor="#ffb800" />
            <stop offset="100%" stopColor="#ffe08a" />
          </linearGradient>
        </defs>
        {Y_LABELS.map(({ value, label }) => {
          const y = yAt(value);
          return (
            <g key={value}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} className="chart-grid" />
              <text x={padL - 6} y={y + 4} className="chart-y-label" textAnchor="end">
                {label}
              </text>
              <text x={padL - 6} y={y - 6} className="chart-y-num" textAnchor="end">
                {value}-{value + 1}
              </text>
            </g>
          );
        })}

        {scored.length > 1 && <path d={linePath} className="chart-line" fill="none" />}

        {points.map((p, i) => {
          const x = xAt(i);
          const day = new Date(p.date).getDate();
          const showLabel = i % showEvery === 0 || i === points.length - 1 || p.is_today;

          return (
            <g key={p.date}>
              {p.score != null && (
                <circle
                  cx={x}
                  cy={yAt(p.score)}
                  r={p.is_today ? 5.5 : 3.5}
                  className={p.is_today ? 'chart-dot chart-dot--today' : 'chart-dot'}
                />
              )}
              {showLabel && (
                <text x={x} y={height - 6} className="chart-x-label" textAnchor="middle">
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
