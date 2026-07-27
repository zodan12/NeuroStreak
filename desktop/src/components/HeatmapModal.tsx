import { useEffect, useMemo } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from './Icons';
import { HeatmapGrid } from './HeatmapGrid';
import type { HeatmapStats } from '@/types';
import './HeatmapModal.css';

interface HeatmapModalProps {
  open: boolean;
  loading: boolean;
  data: HeatmapStats | null;
  months: { year: number; month: number; label: string }[];
  selectedYear: number;
  selectedMonth: number;
  onClose: () => void;
  onMonthChange: (year: number, month: number) => void;
  onRefresh: () => void;
}

export function HeatmapModal({
  open,
  loading,
  data,
  months,
  selectedYear,
  selectedMonth,
  onClose,
  onMonthChange,
  onRefresh,
}: HeatmapModalProps) {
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
    <div className="heatmap-modal" role="dialog" aria-modal="true" aria-labelledby="heatmap-title">
      <button type="button" className="heatmap-modal__backdrop glass-backdrop" onClick={onClose} aria-label="Закрыть" />
      <div className="heatmap-modal__sheet glass-modal-sheet glass-sheet-in">
        <span className="glass-edge" aria-hidden />
        <div className="glass-sheet-content heatmap-modal__content">
          <div className="heatmap-modal__header">
            <h2 id="heatmap-title" className="glass-title">Календарь</h2>
            <button type="button" className="heatmap-modal__close glass-pill" onClick={onClose} aria-label="Закрыть">
              <CloseIcon />
            </button>
          </div>

          {months.length > 0 && (
            <div className="heatmap-modal__month-picker" role="group" aria-label="Выбор месяца">
              <button
                type="button"
                className="heatmap-modal__month-btn glass-pill"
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
              <span className="heatmap-modal__month-label">{currentLabel}</span>
              <button
                type="button"
                className="heatmap-modal__month-btn glass-pill"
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
            <p className="heatmap-modal__loading">Загрузка…</p>
          ) : data ? (
            <HeatmapGrid
              data={data}
              fallbackYear={selectedYear}
              fallbackMonth={selectedMonth}
            />
          ) : (
            <p className="heatmap-modal__loading">Не удалось загрузить календарь</p>
          )}
        </div>
      </div>
    </div>
  );
}
