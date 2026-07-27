import type { Habit } from '@shared/types';
import { addDays, isoWeekday, todayStr } from './dates';
import { isDueOnCalendarDay, quotaPeriodBounds, recurrenceLabel } from './recurrence';
import { lifeRestoreInfo } from './lives';
import { buildWidgetToday } from './widgets';
import type { StoredHabit } from './types';

function weekCompletedWeekdays(habit: StoredHabit, today = todayStr()): number[] {
  if (habit.recurrence.kind === 'weekly_quota') {
    const { start, end } = quotaPeriodBounds(habit.created_at, today);
    const set = new Set<number>();
    for (const h of habit.history) {
      if (h >= start && h <= end) set.add(isoWeekday(h));
    }
    return [...set].sort();
  }
  // ISO week Mon-Sun containing today
  const wd = isoWeekday(today);
  const monday = addDays(today, -(wd - 1));
  const sunday = addDays(monday, 6);
  const set = new Set<number>();
  for (const h of habit.history) {
    if (h >= monday && h <= sunday) set.add(isoWeekday(h));
  }
  return [...set].sort();
}

export function toHabitResponse(habit: StoredHabit, today = todayStr()): Habit {
  const history = [...habit.history].sort();
  const daysPassed = habit.failed ? 0 : history.length;
  const percent =
    habit.total_days > 0 ? Math.min(100, Math.round((daysPassed / habit.total_days) * 100)) : 0;
  const dueToday = !habit.failed && isDueOnCalendarDay(habit.recurrence, today, habit.created_at, history);
  const completedToday = history.includes(today);

  return {
    id: habit.id,
    title: habit.title,
    description: habit.description,
    lives: habit.lives,
    days_passed: daysPassed,
    total_days: habit.total_days,
    percent,
    archived: habit.archived,
    failed: habit.failed,
    recurrence: habit.recurrence,
    recurrence_label: recurrenceLabel(habit.recurrence),
    life_restore: lifeRestoreInfo(habit, today),
    due_today: dueToday,
    completed_today: completedToday,
    week_completed_days: weekCompletedWeekdays(habit, today),
    created_at: habit.created_at,
    widget_config: habit.widget_config,
    widget_today: buildWidgetToday(habit, today),
  };
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `h_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
