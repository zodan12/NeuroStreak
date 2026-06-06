import { useEffect, useState } from 'react';
import type { Habit } from '@/types';
import { HeartFilledIcon, HeartOutlineIcon } from './Icons';
import './HabitCard.css';

interface HabitCardProps {
  habit: Habit;
  onOpen: (id: string) => void;
  /** Индекс в списке — задаёт каскадную задержку появления. */
  appearIndex?: number;
}

export function HabitCard({ habit, onOpen, appearIndex = 0 }: HabitCardProps) {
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
        <h2 className="habit-card__title">{habit.title}</h2>
        <div className="habit-card__hearts" aria-label={`Жизни: ${habit.lives} из 2`}>
          {Array.from({ length: 2 }).map((_, i) =>
            i < habit.lives ? (
              <HeartFilledIcon key={i} size={32} className="habit-card__heart habit-card__heart--alive" />
            ) : (
              <HeartOutlineIcon key={i} size={32} className="habit-card__heart habit-card__heart--dead" />
            ),
          )}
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
