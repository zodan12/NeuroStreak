import { useEffect, useMemo, useState } from 'react';
import { ApiError } from '@/services/api';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, PencilIcon } from './Icons';
import { ProductivityChart } from './ProductivityChart';
import { RateDayModal } from './RateDayModal';
import type { ProductivityPeriod, ProductivityPoint } from '@/types';
import { showErrorToast, showProgressSavedToast } from '@/utils/toast';
import './StatisticsModal.css';

interface StatisticsModalProps {
  open: boolean;
  loading: boolean;
  period: ProductivityPeriod;
  months: { year: number; month: number; label: string }[];
  selectedYear: number;
  selectedMonth: number;
  weekOffset: number;
  stats: import('@/types').ProductivityStats | null;
  todayRatedScore: number | null;
  rateOpen: boolean;
  onClose: () => void;
  onPeriodChange: (p: ProductivityPeriod) => void;
  onMonthChange: (year: number, month: number) => void;
  onWeekOffsetChange: (offset: number) => void;
  onRefresh: () => void;
  onOpenRate: () => void;
  onCloseRate: () => void;
  onSaveScore: (score: number, options?: { edit?: boolean }) => Promise<void>;
}

const MAX_WEEK_OFFSET = 12;

const MONTH_GENITIVE_RU = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

/** Парсит ISO дату YYYY-MM-DD как локальную дату (без TZ-сюрпризов). */
function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** «21 – 27 мая» либо «28 апр – 4 мая» если разные месяцы. */
function formatWeekLabel(fromISO: string, toISO: string): string {
  const from = parseISODate(fromISO);
  const to = parseISODate(toISO);
  const fromDay = from.getDate();
  const toDay = to.getDate();
  const fromMonth = MONTH_GENITIVE_RU[from.getMonth()];
  const toMonth = MONTH_GENITIVE_RU[to.getMonth()];
  if (from.getMonth() === to.getMonth()) {
    return `${fromDay} – ${toDay} ${toMonth}`;
  }
  return `${fromDay} ${fromMonth} – ${toDay} ${toMonth}`;
}

const PERIODS: { id: ProductivityPeriod; label: string }[] = [
  { id: 'week', label: 'Неделя' },
  { id: 'month', label: 'Месяц' },
];

type StatsMetric = 'score' | 'wellbeing_score' | 'mood_score';

const METRICS: { id: StatsMetric; label: string; max: number }[] = [
  { id: 'score', label: 'Продуктивность', max: 10 },
  { id: 'wellbeing_score', label: 'Самочувствие', max: 5 },
  { id: 'mood_score', label: 'Настроение', max: 5 },
];

export function StatisticsModal({
  open,
  loading,
  period,
  months,
  selectedYear,
  selectedMonth,
  weekOffset,
  stats,
  todayRatedScore,
  rateOpen,
  onClose,
  onPeriodChange,
  onMonthChange,
  onWeekOffsetChange,
  onRefresh,
  onOpenRate,
  onCloseRate,
  onSaveScore,
}: StatisticsModalProps) {
  const [saving, setSaving] = useState(false);
  const [rateEditMode, setRateEditMode] = useState(false);
  const [statsMetric, setStatsMetric] = useState<StatsMetric>('score');
  const [chartAnimKey, setChartAnimKey] = useState(0);
  const [selectedPoint, setSelectedPoint] = useState<ProductivityPoint | null>(null);

  useEffect(() => {
    if (!open) {
      setStatsMetric('score');
      setSelectedPoint(null);
    }
  }, [open]);

  useEffect(() => {
    if (!stats || !selectedPoint) return;
    setSelectedPoint(stats.points.find((p) => p.date === selectedPoint.date) ?? null);
  }, [stats, selectedPoint?.date]);

  // Быстрая прорисовка линии при каждом открытии и смене периода/метрики.
  useEffect(() => {
    if (!open || loading || !stats) return;
    setChartAnimKey((k) => k + 1);
  }, [open, loading, stats, period, statsMetric, selectedYear, selectedMonth, weekOffset]);

  useEffect(() => {
    if (!open) return;
    void onRefresh();
  }, [open, period, selectedYear, selectedMonth, weekOffset]);

  // Индекс выбранного месяца в списке (months обычно отсортирован свежие → старые).
  const monthIndex = useMemo(
    () => months.findIndex((m) => m.year === selectedYear && m.month === selectedMonth),
    [months, selectedYear, selectedMonth],
  );

  const currentLabel = monthIndex >= 0
    ? months[monthIndex].label
    : new Date(selectedYear, selectedMonth - 1, 1).toLocaleString('ru-RU', {
        month: 'long',
        year: 'numeric',
      });

  const canPrev = monthIndex >= 0 && monthIndex < months.length - 1;
  const canNext = monthIndex > 0;

  const goPrev = () => {
    if (!canPrev) return;
    const next = months[monthIndex + 1];
    onMonthChange(next.year, next.month);
  };
  const goNext = () => {
    if (!canNext) return;
    const next = months[monthIndex - 1];
    onMonthChange(next.year, next.month);
  };

  // Лейбл текущей недели — вычисляем из stats.from/to (актуальная неделя из бэкенда).
  // Пока данных нет — fallback на «Эта неделя» / «N недель назад».
  const weekLabel = useMemo(() => {
    if (stats && stats.from && stats.to) {
      return formatWeekLabel(stats.from, stats.to);
    }
    if (weekOffset === 0) return 'Эта неделя';
    return `${weekOffset} ${weekOffset === 1 ? 'неделя' : 'недели'} назад`;
  }, [stats, weekOffset]);

  const canWeekPrev = weekOffset < MAX_WEEK_OFFSET;
  const canWeekNext = weekOffset > 0;

  const goWeekPrev = () => {
    if (!canWeekPrev) return;
    onWeekOffsetChange(weekOffset + 1);
  };
  const goWeekNext = () => {
    if (!canWeekNext) return;
    onWeekOffsetChange(weekOffset - 1);
  };

  const activeMetric = METRICS.find((m) => m.id === statsMetric) ?? METRICS[0];

  if (!open) return null;

  const ratedScore = todayRatedScore ?? stats?.today_score ?? null;
  const isRatedToday = ratedScore != null;
  const statsTitle =
    statsMetric === 'wellbeing_score'
      ? 'Самочувствие'
      : statsMetric === 'mood_score'
        ? 'Настроение'
        : 'Продуктивность';

  const handleOpenRate = () => {
    setRateEditMode(false);
    onOpenRate();
  };

  const handleRateClick = () => {
    if (isRatedToday) {
      showProgressSavedToast();
      return;
    }
    handleOpenRate();
  };

  const handleEditClick = () => {
    setRateEditMode(true);
    onOpenRate();
  };

  const handleCloseRate = () => {
    setRateEditMode(false);
    onCloseRate();
  };

  const handleSave = async (score: number, edit = false) => {
    setSaving(true);
    try {
      await onSaveScore(score, { edit: edit || rateEditMode });
      setRateEditMode(false);
    } catch (err) {
      if (err instanceof ApiError) {
        showErrorToast(err.message);
      } else {
        showErrorToast('Не удалось сохранить оценку');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="stats-modal" role="dialog" aria-modal="true" aria-labelledby="stats-title">
        <button type="button" className="stats-modal__backdrop glass-backdrop" onClick={onClose} aria-label="Закрыть" />
        <div className="stats-modal__sheet glass-modal-sheet glass-sheet-in">
          <span className="glass-edge" aria-hidden />
          <div className="glass-sheet-content">
          <div className="stats-modal__header">
            <h2 id="stats-title" className="glass-title">{statsTitle}</h2>
            <button type="button" className="stats-modal__close glass-pill" onClick={onClose} aria-label="Закрыть">
              <CloseIcon />
            </button>
          </div>

          <div className="stats-modal__segments stats-modal__segments--metrics" role="tablist" aria-label="Показатель">
            {METRICS.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={statsMetric === m.id}
                className={`stats-modal__segment glass-segment ${statsMetric === m.id ? 'glass-segment--active accent-gradient' : ''}`}
                onClick={() => setStatsMetric(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="stats-modal__segments" role="tablist">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={period === p.id}
                className={`stats-modal__segment glass-segment ${period === p.id ? 'glass-segment--active accent-gradient' : ''}`}
                onClick={() => onPeriodChange(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          {period === 'month' && months.length > 0 && (
            <div className="stats-modal__month-picker" role="group" aria-label="Выбор месяца">
              <button
                type="button"
                className="stats-modal__month-btn glass-pill"
                onClick={goPrev}
                disabled={!canPrev}
                aria-label="Предыдущий месяц"
              >
                <ChevronLeftIcon />
              </button>
              <span className="stats-modal__month-label">{currentLabel}</span>
              <button
                type="button"
                className="stats-modal__month-btn glass-pill"
                onClick={goNext}
                disabled={!canNext}
                aria-label="Следующий месяц"
              >
                <ChevronRightIcon />
              </button>
            </div>
          )}

          {period === 'week' && (
            <div className="stats-modal__month-picker" role="group" aria-label="Выбор недели">
              <button
                type="button"
                className="stats-modal__month-btn glass-pill"
                onClick={goWeekPrev}
                disabled={!canWeekPrev}
                aria-label="Предыдущая неделя"
              >
                <ChevronLeftIcon />
              </button>
              <span className="stats-modal__month-label">{weekLabel}</span>
              <button
                type="button"
                className="stats-modal__month-btn glass-pill"
                onClick={goWeekNext}
                disabled={!canWeekNext}
                aria-label="Следующая неделя"
              >
                <ChevronRightIcon />
              </button>
            </div>
          )}

          <div className="stats-modal__chart-panel">
            <div className="stats-modal__chart glass-inset">
              {loading || !stats ? (
                <p className="stats-modal__loading">Загрузка графика…</p>
              ) : (
                <ProductivityChart
                  key={chartAnimKey}
                  points={stats.points}
                  period={period}
                  metric={statsMetric}
                  maxScore={activeMetric.max}
                  animateDraw
                  onPointClick={setSelectedPoint}
                  selectedPoint={selectedPoint}
                />
              )}
            </div>
          </div>

          {statsMetric === 'score' && (
          <div className="stats-modal__rate-row">
            <button
              type="button"
              className={`stats-modal__rate-btn glass-cta accent-gradient ${isRatedToday ? 'stats-modal__rate-btn--pressed' : ''}`}
              onClick={handleRateClick}
              aria-disabled={isRatedToday}
            >
              {isRatedToday
                ? `Сегодня оценено: ${ratedScore}/10`
                : 'Оценить сегодняшний день'}
            </button>
            {isRatedToday && (
              <button
                type="button"
                className="stats-modal__edit-btn"
                onClick={handleEditClick}
                aria-label="Изменить оценку за сегодня"
              >
                <span className="stats-modal__edit-glass" aria-hidden />
                <PencilIcon size={14} />
              </button>
            )}
          </div>
          )}
          </div>
        </div>
      </div>

      <RateDayModal
        open={rateOpen}
        initialScore={ratedScore ?? undefined}
        alreadyRated={isRatedToday}
        saving={saving}
        editMode={rateEditMode}
        onClose={handleCloseRate}
        onSave={handleSave}
      />
    </>
  );
}
