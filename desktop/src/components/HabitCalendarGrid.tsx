import { useMemo } from 'react';
import type { HabitCalendarDay, HabitCalendarStats } from '@/types';
import './HabitCalendarModal.css';

const WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatISO(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function buildMonthCells(year: number, month: number, days: HabitCalendarDay[], todayKey: string) {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7;

  const cells: (HabitCalendarDay | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = formatISO(year, month, d);
    cells.push(
      byDate.get(iso) ?? {
        date: iso,
        completed: false,
        due: false,
        is_today: iso === todayKey,
      },
    );
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

interface HabitCalendarGridProps {
  data: HabitCalendarStats;
  fallbackYear: number;
  fallbackMonth: number;
}

export function HabitCalendarGrid({ data, fallbackYear, fallbackMonth }: HabitCalendarGridProps) {
  const year = data.year || fallbackYear;
  const month = data.month || fallbackMonth;

  const cells = useMemo(
    () => buildMonthCells(year, month, data.days, data.today),
    [year, month, data.days, data.today],
  );

  const completedCount = data.days.filter((d) => d.completed).length;
  const dueCount = data.days.filter((d) => d.due && d.date <= data.today).length;

  return (
    <div className="habit-cal">
      <p className="habit-cal__summary">
        {completedCount > 0
          ? `Выполнено ${completedCount}${dueCount > 0 ? ` из ${dueCount} дней` : ' дней'}`
          : 'Нет отметок за этот месяц'}
      </p>

      <div className="habit-cal__calendar glass-inset">
        <div className="habit-cal__month-grid" role="grid" aria-label="Календарь привычки">
          {WEEKDAY_LABELS.map((label) => (
            <span key={label} className="habit-cal__weekday-head" role="columnheader">
              {label}
            </span>
          ))}

          {cells.map((cell, idx) => {
            if (!cell) {
              return <span key={`pad-${idx}`} className="habit-cal__cell habit-cal__cell--pad" aria-hidden />;
            }

            const dayNum = parseISODate(cell.date).getDate();
            const isFuture = cell.date > data.today;

            return (
              <div
                key={cell.date}
                role="gridcell"
                className={[
                  'habit-cal__cell',
                  cell.completed ? 'habit-cal__cell--done' : '',
                  cell.is_today ? 'habit-cal__cell--today' : '',
                  isFuture ? 'habit-cal__cell--future' : '',
                ].filter(Boolean).join(' ')}
                aria-label={
                  cell.completed
                    ? `${dayNum}: выполнено`
                    : cell.due
                      ? `${dayNum}: не выполнено`
                      : `${dayNum}: без отметки`
                }
              >
                <span className="habit-cal__day-num">{dayNum}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
