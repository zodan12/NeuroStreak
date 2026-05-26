import { useEffect, useState } from 'react';
import { CloseIcon } from './Icons';
import { ProductivityChart } from './ProductivityChart';
import { RateDayModal } from './RateDayModal';
import type { ProductivityPeriod } from '@/types';
import './StatisticsModal.css';

interface StatisticsModalProps {
  open: boolean;
  loading: boolean;
  period: ProductivityPeriod;
  months: { year: number; month: number; label: string }[];
  selectedYear: number;
  selectedMonth: number;
  stats: import('@/types').ProductivityStats | null;
  rateOpen: boolean;
  onClose: () => void;
  onPeriodChange: (p: ProductivityPeriod) => void;
  onMonthChange: (year: number, month: number) => void;
  onRefresh: () => void;
  onOpenRate: () => void;
  onCloseRate: () => void;
  onSaveScore: (score: number) => Promise<void>;
}

const PERIODS: { id: ProductivityPeriod; label: string }[] = [
  { id: 'week', label: 'Неделя' },
  { id: 'two_weeks', label: '2 недели' },
  { id: 'month', label: 'Месяц' },
];

export function StatisticsModal({
  open,
  loading,
  period,
  months,
  selectedYear,
  selectedMonth,
  stats,
  rateOpen,
  onClose,
  onPeriodChange,
  onMonthChange,
  onRefresh,
  onOpenRate,
  onCloseRate,
  onSaveScore,
}: StatisticsModalProps) {
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    void onRefresh();
  }, [open, period, selectedYear, selectedMonth]);

  if (!open) return null;

  const handlePeriod = (p: ProductivityPeriod) => {
    onPeriodChange(p);
  };

  const handleSave = async (score: number) => {
    setSaving(true);
    try {
      await onSaveScore(score);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="stats-modal" role="dialog" aria-modal="true" aria-labelledby="stats-title">
        <button type="button" className="stats-modal__backdrop" onClick={onClose} aria-label="Закрыть" />
        <div className="stats-modal__sheet">
          <div className="stats-modal__header">
            <h2 id="stats-title">Продуктивность</h2>
            <button type="button" className="stats-modal__close" onClick={onClose} aria-label="Закрыть">
              <CloseIcon />
            </button>
          </div>

          <div className="stats-modal__segments" role="tablist">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={period === p.id}
                className={`stats-modal__segment ${period === p.id ? 'stats-modal__segment--active accent-gradient' : ''}`}
                onClick={() => handlePeriod(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          {period === 'month' && months.length > 0 && (
            <select
              className="stats-modal__select"
              value={`${selectedYear}-${selectedMonth}`}
              onChange={(e) => {
                const [y, m] = e.target.value.split('-').map(Number);
                onMonthChange(y, m);
              }}
            >
              {months.map((mo) => (
                <option key={`${mo.year}-${mo.month}`} value={`${mo.year}-${mo.month}`}>
                  {mo.label}
                </option>
              ))}
            </select>
          )}

          <div className="stats-modal__chart">
            {loading || !stats ? (
              <p className="stats-modal__loading">Загрузка графика…</p>
            ) : (
              <ProductivityChart points={stats.points} />
            )}
          </div>

          <button
            type="button"
            className="stats-modal__rate-btn accent-gradient"
            onClick={onOpenRate}
            disabled={stats?.today_score != null}
          >
            {stats?.today_score != null
              ? `Сегодня оценено: ${stats.today_score}/10`
              : 'Оценить сегодняшний день'}
          </button>
        </div>
      </div>

      <RateDayModal
        open={rateOpen}
        initialScore={stats?.today_score ?? undefined}
        alreadyRated={stats?.today_score != null}
        saving={saving}
        onClose={onCloseRate}
        onSave={handleSave}
      />
    </>
  );
}
