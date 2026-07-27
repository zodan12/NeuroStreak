import { useEffect, useMemo } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from './Icons';
import { HabitCalendarGrid } from './HabitCalendarGrid';
import type { HabitCalendarStats } from '@/types';
import './HabitCalendarModal.css';

interface HabitCalendarModalProps {
  open: boolean;
  loading: boolean;
  data: HabitCalendarStats | null;
  months: { year: number; month: number; label: string }[];
  selectedYear: number;
  selectedMonth: number;
  onClose: () => void;
  onMonthChange: (year: number, month: number) => void;
  onRefresh: () => void;
}

export function HabitCalendarModal({
  open,
  loading,
  data,
  months,
  selectedYear,
  selectedMonth,
  onClose,
  onMonthChange,
  onRefresh,
}: HabitCalendarModalProps) {
  useEffect(() => {
    if (!open) return;
    void onRefresh();
  }, [open, selectedYear, selectedMonth, onRefresh]);

  const monthIndex = useMemo(
    () => months.findIndex((m) => m.year === selectedYear && m.month === selectedMonth),
    [months, selectedYear, selectedMonth],
  );

  const currentLabel =
    monthIndex >= 0
      ? months[monthIndex].label
      : new Date(selectedYear, selectedMonth - 1, 1).toLocaleString('ru-RU', {
          month: 'long',
          year: 'numeric',
        });

  const canPrev = monthIndex >= 0 && monthIndex < months.length - 1;
  const canNext = monthIndex > 0;

  if (!open) return null;

  return (
    <div className="habit-cal-modal" role="dialog" aria-modal="true" aria-labelledby="habit-cal-title">
      <button type="button" className="habit-cal-modal__backdrop glass-backdrop" onClick={onClose} aria-label="Закрыть" />
      <div className="habit-cal-modal__sheet glass-modal-sheet glass-sheet-in">
        <span className="glass-edge" aria-hidden />
        <div className="glass-sheet-content habit-cal-modal__content">
          <div className="habit-cal-modal__header">
            <div>
              <h2 id="habit-cal-title" className="glass-title">Календарь привычки</h2>
              {data?.title && <p className="habit-cal-modal__subtitle">{data.title}</p>}
            </div>
            <button type="button" className="habit-cal-modal__close glass-pill" onClick={onClose} aria-label="Закрыть">
              <CloseIcon />
            </button>
          </div>

          {months.length > 0 && (
            <div className="habit-cal-modal__month-picker" role="group" aria-label="Выбор месяца">
              <button
                type="button"
                className="habit-cal-modal__month-btn glass-pill"
                onClick={() => {
                  if (!canPrev) return;
                  const next = months[monthIndex + 1];
                  onMonthChange(next.year, next.month);
                }}
                disabled={!canPrev}
                aria-label="Предыдущий месяц"
              >
                <ChevronLeftIcon />
              </button>
              <span className="habit-cal-modal__month-label">{currentLabel}</span>
              <button
                type="button"
                className="habit-cal-modal__month-btn glass-pill"
                onClick={() => {
                  if (!canNext) return;
                  const next = months[monthIndex - 1];
                  onMonthChange(next.year, next.month);
                }}
                disabled={!canNext}
                aria-label="Следующий месяц"
              >
                <ChevronRightIcon />
              </button>
            </div>
          )}

          {loading && !data ? (
            <p className="habit-cal-modal__loading">Загрузка…</p>
          ) : data ? (
            <HabitCalendarGrid
              data={data}
              fallbackYear={selectedYear}
              fallbackMonth={selectedMonth}
            />
          ) : (
            <p className="habit-cal-modal__loading">Не удалось загрузить календарь</p>
          )}
        </div>
      </div>
    </div>
  );
}
