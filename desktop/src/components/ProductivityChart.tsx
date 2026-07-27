import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import type { ProductivityPoint } from '@/types';
import { useThemeStore } from '@/store/themeStore';
import './ProductivityChart.css';

interface ProductivityChartProps {
  points: ProductivityPoint[];
  period?: 'week' | 'month' | 'two_weeks';
  /** Какое поле рисовать на графике */
  metric?: 'score' | 'wellbeing_score' | 'mood_score';
  maxScore?: number;
  /** Быстрая прорисовка линии при показе */
  animateDraw?: boolean;
  onDrawComplete?: () => void;
  onPointClick?: (point: ProductivityPoint) => void;
  selectedPoint?: ProductivityPoint | null;
}

/** Палитра как у шкалы прогресса привычки (HabitCard). */
const CHART_GRADIENT_BY_THEME = {
  cosmos: [
    { t: 0, r: 0, g: 212, b: 255 },
    { t: 0.55, r: 0, g: 232, b: 176 },
    { t: 1, r: 80, g: 232, b: 168 },
  ],
  pastel: [
    { t: 0, r: 158, g: 228, b: 192 },
    { t: 0.55, r: 196, g: 181, b: 253 },
    { t: 1, r: 249, g: 180, b: 217 },
  ],
} as const;

function chartColorAt(t: number, stops: readonly { t: number; r: number; g: number; b: number }[]): string {
  const clamped = Math.min(1, Math.max(0, t));
  let i = 0;
  while (i < stops.length - 1 && stops[i + 1].t < clamped) i++;
  const a = stops[i];
  const b = stops[Math.min(i + 1, stops.length - 1)];
  const span = b.t - a.t || 1;
  const u = (clamped - a.t) / span;
  const r = Math.round(a.r + (b.r - a.r) * u);
  const g = Math.round(a.g + (b.g - a.g) * u);
  const bl = Math.round(a.b + (b.b - a.b) * u);
  return `rgb(${r}, ${g}, ${bl})`;
}

/** Мягкое сглаживание без перелёта за точки данных. */
function softLinePath(pts: { x: number; y: number }[], tension = 16): string {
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
    const yLo = Math.min(p1.y, p2.y);
    const yHi = Math.max(p1.y, p2.y);
    const cp1x = p1.x + (p2.x - p0.x) / tension;
    const cp1y = Math.min(yHi, Math.max(yLo, p1.y + (p2.y - p0.y) / tension));
    const cp2x = p2.x - (p3.x - p1.x) / tension;
    const cp2y = Math.min(yHi, Math.max(yLo, p2.y - (p3.y - p1.y) / tension));
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function applyStrokeLength(path: RefObject<SVGPathElement | null>) {
  if (path.current) {
    path.current.style.setProperty('--stroke-len', `${path.current.getTotalLength()}`);
  }
}

function pointValue(
  p: ProductivityPoint,
  metric: 'score' | 'wellbeing_score' | 'mood_score',
): number | null | undefined {
  if (metric === 'wellbeing_score') return p.wellbeing_score;
  if (metric === 'mood_score') return p.mood_score;
  return p.score;
}

function formatTooltipDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    weekday: 'short',
  });
}

export function ProductivityChart({
  points,
  period,
  metric = 'score',
  maxScore = 10,
  animateDraw = false,
  onDrawComplete,
  onPointClick,
  selectedPoint,
}: ProductivityChartProps) {
  const theme = useThemeStore((s) => s.theme);
  const gradientStops = CHART_GRADIENT_BY_THEME[theme];
  const lineRef = useRef<SVGPathElement>(null);
  const glowRef = useRef<SVGPathElement>(null);
  const drawReportedRef = useRef(false);

  useEffect(() => {
    drawReportedRef.current = false;
  }, [animateDraw, points, period, metric, maxScore]);

  const chartData = useMemo(() => {
    if (points.length === 0) return null;

    const VW = 390;
    const VH = 280;
    const padL = 16;
    const padR = 6;
    const padT = 18;
    const padB = 20;
    const yInset = 8;
    const chartW = VW - padL - padR;
    const chartH = VH - padT - padB;
    const plotH = chartH - yInset * 2;
    const minScore = 1;
    const maxScoreVal = maxScore;

    const valueOf = (p: ProductivityPoint) => pointValue(p, metric);

    const xAt = (i: number) => padL + (i / Math.max(points.length - 1, 1)) * chartW;
    const yAt = (score: number) =>
      padT + yInset + plotH - ((score - minScore) / (maxScoreVal - minScore)) * plotH;

    const scored = points
      .map((p, i) => {
        const v = valueOf(p);
        return v != null ? { i, x: xAt(i), y: yAt(v), p, v } : null;
      })
      .filter((v): v is NonNullable<typeof v> => v != null);

    const pathD = softLinePath(scored.map((s) => ({ x: s.x, y: s.y })));
    const lastScoredIndex = scored.length - 1;
    const isMonth = period === 'month' || points.length > 14;
    const showXEvery = isMonth ? Math.max(1, Math.ceil(points.length / 6)) : 1;
    const yMinor = Array.from({ length: maxScoreVal }, (_, i) => i + 1);
    const yNumLabels = yMinor;
    const vGridCount = Math.max(points.length - 1, 1);
    const vGridXs = Array.from(
      { length: vGridCount + 1 },
      (_, i) => padL + (i / vGridCount) * chartW,
    );

    return {
      VW,
      VH,
      padL,
      padR,
      padT,
      padB,
      xAt,
      yAt,
      scored,
      pathD,
      chartW,
      chartH,
      lastScoredIndex,
      showXEvery,
      yNumLabels,
      yMinor,
      vGridXs,
    };
  }, [points, period, metric, maxScore]);

  useLayoutEffect(() => {
    if (!animateDraw || !chartData) return;
    applyStrokeLength(lineRef);
    applyStrokeLength(glowRef);

    if (chartData.scored.length <= 1) {
      if (!drawReportedRef.current) {
        drawReportedRef.current = true;
        onDrawComplete?.();
      }
      return;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (!drawReportedRef.current) {
        drawReportedRef.current = true;
        onDrawComplete?.();
      }
    }
  }, [animateDraw, chartData, onDrawComplete]);

  const handleDrawEnd = () => {
    if (!animateDraw || drawReportedRef.current) return;
    drawReportedRef.current = true;
    onDrawComplete?.();
  };

  if (!chartData) {
    return <p className="chart-empty">Нет данных за период</p>;
  }

  const {
    VW,
    VH,
    padL,
    padR,
    padT,
    padB,
    xAt,
    yAt,
    scored,
    pathD,
    chartW,
    chartH,
    lastScoredIndex,
    showXEvery,
    yNumLabels,
    yMinor,
    vGridXs,
  } = chartData;

  const wrapClass = animateDraw ? 'chart-wrap chart-wrap--draw' : 'chart-wrap';
  const tooltipIndex = selectedPoint ? points.findIndex((p) => p.date === selectedPoint.date) : -1;
  const tooltipValue = selectedPoint ? pointValue(selectedPoint, metric) : null;
  const tooltipPos = tooltipIndex >= 0 && tooltipValue != null
    ? { x: xAt(tooltipIndex), y: yAt(tooltipValue) }
    : null;
  const tooltipSide = tooltipPos
    ? tooltipPos.x < VW * 0.22
      ? 'left'
      : tooltipPos.x > VW * 0.78
        ? 'right'
        : 'center'
    : 'center';
  const tooltipHabits = selectedPoint?.habits ?? [];
  const tooltipDone = tooltipHabits.filter((h) => h.completed);
  const tooltipMissed = tooltipHabits.filter((h) => h.due && !h.completed);

  return (
    <div className={wrapClass}>
      <svg
        viewBox={`0 0 ${VW} ${VH}`}
        className="chart-svg"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={
          metric === 'wellbeing_score'
            ? 'График самочувствия'
            : metric === 'mood_score'
              ? 'График настроения'
              : 'График продуктивности'
        }
      >
        <defs>
          <linearGradient id="chartLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--chart-line-start)" />
            <stop offset="55%" stopColor="var(--chart-line-mid)" />
            <stop offset="100%" stopColor="var(--chart-line-end)" />
          </linearGradient>
          <filter id="chartLineGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <clipPath id="chartPlotClip">
            <rect x={padL} y={padT} width={chartW} height={chartH} />
          </clipPath>
        </defs>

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

        <line x1={padL} y1={padT} x2={padL} y2={VH - padB} className="chart-axis" />
        <line x1={padL} y1={VH - padB} x2={VW - padR} y2={VH - padB} className="chart-axis" />

        {yNumLabels.map((v) => (
          <text key={`yt-${v}`} x={padL - 4} y={yAt(v) + 3} className="chart-y-num" textAnchor="end">
            {v}
          </text>
        ))}

        {scored.length > 1 && (
          <g clipPath="url(#chartPlotClip)">
            <path
              ref={glowRef}
              d={pathD}
              className="chart-line chart-line--underglow"
              fill="none"
            />
            <path
              ref={lineRef}
              d={pathD}
              className="chart-line"
              fill="none"
              filter="url(#chartLineGlow)"
              onAnimationEnd={handleDrawEnd}
            />
          </g>
        )}

        {points.map((p, i) => {
          const x = xAt(i);
          const day = new Date(p.date).getDate();
          const showLabel = i % showXEvery === 0 || i === points.length - 1 || p.is_today;

          return (
            <g key={p.date}>
              {(() => {
                const v = pointValue(p, metric);
                if (v == null) return null;
                const scoredIdx = scored.findIndex((s) => s.i === i);
                const t = lastScoredIndex > 0 && scoredIdx >= 0
                  ? scoredIdx / lastScoredIndex
                  : i / Math.max(points.length - 1, 1);
                const clickable = Boolean(onPointClick);
                return (
                  <g
                    className={clickable ? 'chart-dot-hit' : undefined}
                    role={clickable ? 'button' : undefined}
                    tabIndex={clickable ? 0 : undefined}
                    aria-label={clickable ? `Статистика за ${p.date}` : undefined}
                    onClick={clickable ? () => onPointClick?.(p) : undefined}
                    onKeyDown={clickable ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onPointClick?.(p);
                      }
                    } : undefined}
                  >
                    <circle cx={x} cy={yAt(v)} r={9} className="chart-dot-touch" />
                    <circle
                      cx={x}
                      cy={yAt(v)}
                      r={p.is_today ? 4.5 : 3.5}
                      className={p.is_today ? 'chart-dot chart-dot--today' : 'chart-dot'}
                      fill={chartColorAt(t, gradientStops)}
                    />
                  </g>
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

      {selectedPoint && tooltipPos && (
        <div
          className={`chart-tooltip chart-tooltip--${tooltipSide}`}
          style={{
            left: `${(tooltipPos.x / VW) * 100}%`,
            top: `${(tooltipPos.y / VH) * 100}%`,
          }}
        >
          <div className="chart-tooltip__head">
            <span>{formatTooltipDate(selectedPoint.date)}</span>
            <b>{pointValue(selectedPoint, metric) ?? '—'}</b>
          </div>
          <div className="chart-tooltip__scores">
            <span>П: {selectedPoint.score ?? '—'}</span>
            <span>Н: {selectedPoint.mood_score ?? '—'}</span>
            <span>С: {selectedPoint.wellbeing_score ?? '—'}</span>
          </div>
          {tooltipHabits.length === 0 ? (
            <p className="chart-tooltip__empty">Нет привычек</p>
          ) : (
            <div className="chart-tooltip__habits">
              {tooltipDone.slice(0, 3).map((h) => (
                <span key={h.id} className="chart-tooltip__habit chart-tooltip__habit--done">✓ {h.title}</span>
              ))}
              {tooltipMissed.slice(0, 3).map((h) => (
                <span key={h.id} className="chart-tooltip__habit">· {h.title}</span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
