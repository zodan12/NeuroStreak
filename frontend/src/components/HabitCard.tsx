import type { Habit } from '@/types';
import { HeartIcon } from './Icons';
import './HabitCard.css';

interface HabitCardProps {
  habit: Habit;
}

export function HabitCard({ habit }: HabitCardProps) {
  const fillPercent = habit.lives > 0 ? habit.percent : 0;

  return (
    <article className="habit-card">
      <div className="habit-card__top">
        <h2 className="habit-card__title">{habit.title}</h2>
        <div className="habit-card__meta">
          <div className="habit-card__hearts" aria-label={`Жизни: ${habit.lives} из 2`}>
            {Array.from({ length: 2 }).map((_, i) => (
              <HeartIcon
                key={i}
                className={i < habit.lives ? 'habit-card__heart--alive' : 'habit-card__heart--dead'}
              />
            ))}
          </div>
          <div className="habit-card__stats">
            <span className="habit-card__percent">{fillPercent}%</span>
            <span className="habit-card__fraction">
              {habit.days_passed}/{habit.total_days}
            </span>
          </div>
        </div>
      </div>

      <div className="habit-card__bar" role="progressbar" aria-valuenow={fillPercent} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="habit-card__bar-fill accent-gradient"
          style={{ width: `${fillPercent}%` }}
        />
      </div>
    </article>
  );
}
