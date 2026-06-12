import { useEffect, useState } from 'react';
import type { Habit, UpdateHabitWidgetProgressRequest } from '@/types';
import { showLifeRestoreToast } from '@/utils/toast';
import { HabitLivesControl } from './HabitLivesControl';
import { HabitTrackingWidget } from './HabitTrackingWidget';
import './HabitCard.css';

interface HabitCardProps {
  habit: Habit;
  onOpen: (id: string) => void;
  onWidgetAction: (id: string, data: UpdateHabitWidgetProgressRequest) => Promise<void>;
  /** Индекс в списке — задаёт каскадную задержку появления. */
  appearIndex?: number;
}

export function HabitCard({ habit, onOpen, onWidgetAction, appearIndex = 0 }: HabitCardProps) {
  const fillPercent = habit.lives > 0 ? habit.percent : 0;

  const cardDelayMs = Math.min(appearIndex, 6) * 80;

  const [animated, setAnimated] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => setAnimated(fillPercent), 60 + cardDelayMs);
    return () => window.clearTimeout(id);
  }, [fillPercent, cardDelayMs]);

  return (
    <article
      className="habit-card glass-surface glass-appear"
      style={{ animationDelay: `${cardDelayMs}ms` }}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(habit.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(habit.id);
        }
      }}
    >
      <span className="glass-edge" aria-hidden />

      <div className="habit-card__header">
        <div className="habit-card__title-wrap">
          <h2 className="habit-card__title">{habit.title}</h2>
          {habit.recurrence_label && habit.recurrence?.kind !== 'daily' && (
            <p className="habit-card__recurrence">{habit.recurrence_label}</p>
          )}
        </div>
        <div className="habit-card__tools">
          <HabitTrackingWidget habit={habit} onAction={onWidgetAction} />
          <HabitLivesControl
            lives={habit.lives}
            lifeRestore={habit.life_restore}
            onRestoreInfo={() => {
              const r = habit.life_restore;
              if (r?.active) {
                showLifeRestoreToast(r.days, r.hours, r.minutes);
              }
            }}
          />
        </div>
      </div>

      <div className="habit-card__progress-container">
        <div
          className="habit-card__progress-bar"
          style={{ width: `${animated}%` }}
          role="progressbar"
          aria-valuenow={fillPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>

      <div className="habit-card__footer">
        <span className="habit-card__fraction">
          {habit.days_passed}/{habit.total_days} дней
        </span>
        <span className="habit-card__percent">{fillPercent}%</span>
      </div>
    </article>
  );
}
