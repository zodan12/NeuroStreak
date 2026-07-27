import { useEffect, useMemo, useState } from 'react';
import type { HeatmapDay, HeatmapStats } from '@/types';
import './HeatmapModal.css';

const WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatISO(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function resolveYearMonth(data: HeatmapStats, fallbackYear: number, fallbackMonth: number) {
  let year = data.year;
  let month = data.month;
  if (!year || !month) {
    const src = data.from || data.to;
    if (src) {
      const [y, m] = src.split('-').map(Number);
      year = y;
      month = m;
    }
  }
  return {
    year: year || fallbackYear,
    month: month || fallbackMonth,
  };
}

function emptyDay(iso: string): HeatmapDay {
  return {
    date: iso,
    score: null,
    level: 0,
    habits_completed: 0,
    habits_due: 0,
    is_today: false,
  };
}

function buildMonthCells(year: number, month: number, days: HeatmapDay[], todayKey: string) {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7;

  const cells: (HeatmapDay | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = formatISO(year, month, d);
    const existing = byDate.get(iso);
    cells.push(
      existing ?? {
        ...emptyDay(iso),
        is_today: iso === todayKey,
      },
    );
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function formatDayLabel(iso: string): string {
  return parseISODate(iso).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

interface HeatmapGridProps {
  data: HeatmapStats;
  fallbackYear: number;
  fallbackMonth: number;
}

export function HeatmapGrid({ data, fallbackYear, fallbackMonth }: HeatmapGridProps) {
  const [selected, setSelected] = useState<HeatmapDay | null>(null);

  const { year, month } = resolveYearMonth(data, fallbackYear, fallbackMonth);

  useEffect(() => {
    setSelected(null);
  }, [year, month]);

  const cells = useMemo(
    () => buildMonthCells(year, month, data.days, data.today),
    [year, month, data.days, data.today],
  );

  const scoredDays = data.days.filter((d) => d.score != null);
  const avgScore =
    scoredDays.length > 0
      ? Math.round(scoredDays.reduce((s, d) => s + (d.score ?? 0), 0) / scoredDays.length)
      : null;

  return (
    <div className="heatmap">
      <div className="heatmap__summary">
        {scoredDays.length > 0 ? (
          <>
            <span className="heatmap__summary-value">{scoredDays.length}</span>
            <span className="heatmap__summary-label">
              {' '}
              {scoredDays.length === 1 ? 'день' : scoredDays.length < 5 ? 'дня' : 'дней'} с оценкой
              {avgScore != null && ` · средний ${avgScore}`}
            </span>
          </>
        ) : (
          <span className="heatmap__summary-label">Заполните чек-лист — появятся цвета дней</span>
        )}
      </div>

      <div className="heatmap__calendar glass-inset">
        <div className="heatmap__month-grid" role="grid" aria-label="Календарь месяца">
          {WEEKDAY_LABELS.map((label) => (
            <span key={label} className="heatmap__weekday-head" role="columnheader">
              {label}
            </span>
          ))}

          {cells.map((cell, idx) => {
            if (!cell) {
              return <span key={`pad-${idx}`} className="heatmap__cell heatmap__cell--pad" aria-hidden />;
            }

            const dayNum = parseISODate(cell.date).getDate();
            const isSelected = selected?.date === cell.date;
            const isFuture = cell.date > data.today;

            return (
              <button
                key={cell.date}
                type="button"
                role="gridcell"
                className={`heatmap__cell heatmap__cell--l${cell.level}${cell.is_today ? ' heatmap__cell--today' : ''}${isSelected ? ' heatmap__cell--selected' : ''}${isFuture ? ' heatmap__cell--future' : ''}`}
                disabled={isFuture}
                aria-label={
                  cell.score != null
                    ? `${formatDayLabel(cell.date)}, балл ${cell.score}`
                    : `${formatDayLabel(cell.date)}, нет данных`
                }
                onClick={() => setSelected(isSelected ? null : cell)}
              >
                <span className="heatmap__day-num">{dayNum}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="heatmap__detail glass-inset" aria-live="polite">
        {selected ? (
          <>
            <p className="heatmap__detail-date">{formatDayLabel(selected.date)}</p>
            {selected.score != null ? (
              <div className="heatmap__detail-metrics">
                {selected.wellbeing_score != null && (
                  <span>Самочувствие {selected.wellbeing_score}/5</span>
                )}
                {selected.mood_score != null && (
                  <span>Настроение {selected.mood_score}/5</span>
                )}
                {selected.habits_due > 0 && (
                  <span>
                    Привычки {selected.habits_completed}/{selected.habits_due}
                  </span>
                )}
              </div>
            ) : (
              <p className="heatmap__detail-empty">Нет данных — заполните чек-лист за этот день</p>
            )}
          </>
        ) : (
          <p className="heatmap__detail-hint">Нажмите на день, чтобы увидеть детали</p>
        )}
      </div>

      <div className="heatmap__legend" aria-hidden>
        <span className="heatmap__legend-label">Слабее</span>
        <span className="heatmap__swatch heatmap__swatch--l0" />
        <span className="heatmap__swatch heatmap__swatch--l1" />
        <span className="heatmap__swatch heatmap__swatch--l2" />
        <span className="heatmap__swatch heatmap__swatch--l3" />
        <span className="heatmap__swatch heatmap__swatch--l4" />
        <span className="heatmap__legend-label">Сильнее</span>
      </div>
    </div>
  );
}
