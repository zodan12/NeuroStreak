import { useEffect, useMemo, useState } from 'react';
import type { Habit } from '@/types';
import './PersonalityProgress.css';

interface PersonalityProgressProps {
  habits: Habit[];
}

/** +1% за каждый выполненный день любой привычки, максимум 100%. */
export function personalityPercent(habits: Habit[]): number {
  const total = habits.reduce(
    (sum, h) => sum + (h.failed ? 0 : h.days_passed),
    0,
  );
  return Math.min(100, total);
}

export function PersonalityProgress({ habits }: PersonalityProgressProps) {
  const percent = useMemo(() => personalityPercent(habits), [habits]);

  const [animated, setAnimated] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => setAnimated(percent), 120);
    return () => window.clearTimeout(id);
  }, [percent]);

  return (
    <section className="personality glass-surface glass-appear" aria-label="Прогресс личности">
      <span className="glass-edge" aria-hidden />

      <div className="personality__header">
        <h2 className="personality__title">Прогресс личности</h2>
        <span className="personality__percent">{percent}%</span>
      </div>

      <div className="personality__bar-container">
        <div
          className="personality__bar"
          style={{ width: `${animated}%` }}
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>

      <p className="personality__hint">+1% за каждый выполненный день привычки</p>
    </section>
  );
}
