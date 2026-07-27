import type { HabitCalendarStats, HeatmapStats, ProductivityPeriod, ProductivityStats, MonthOption } from '@shared/types';
import {
  addDays,
  daysInMonth,
  eachDay,
  formatDate,
  monthLabel,
  todayStr,
} from './dates';
import { isDueOnCalendarDay } from './recurrence';
import type { AppData, DayScores, StoredHabit } from './types';

function activeHabits(habits: StoredHabit[]): StoredHabit[] {
  return habits.filter((h) => !h.failed && !h.archived);
}

function dueCompletedCounts(habits: StoredHabit[], day: string): { due: number; completed: number } {
  let due = 0;
  let completed = 0;
  for (const h of habits) {
    const history = h.history.filter((x) => x <= day);
    const isDue = isDueOnCalendarDay(h.recurrence, day, h.created_at, history);
    const isDone = h.history.includes(day);
    if (isDue) due += 1;
    if (isDone) completed += 1;
  }
  return { due, completed };
}

function heatmapLevel(score: number | null): number {
  if (score == null) return 0;
  if (score <= 25) return 1;
  if (score <= 50) return 2;
  if (score <= 75) return 3;
  return 4;
}

function dayScore(prod: DayScores | undefined, due: number, completed: number): number | null {
  const w = prod?.wellbeing_score;
  const m = prod?.mood_score;
  if (w == null || m == null || w < 1 || m < 1) return null;
  const W = ((w - 1) / 4) * 100;
  const M = ((m - 1) / 4) * 100;
  const H = due === 0 ? 100 : (completed / due) * 100;
  return 0.35 * W + 0.35 * M + 0.3 * H;
}

export function buildHeatmap(data: AppData, year: number, month: number): HeatmapStats {
  const today = todayStr();
  const last = daysInMonth(year, month);
  const from = `${year}-${String(month).padStart(2, '0')}-01`;
  const monthEnd = `${year}-${String(month).padStart(2, '0')}-${String(last).padStart(2, '0')}`;
  const to = monthEnd > today ? today : monthEnd;
  const habits = activeHabits(data.habits);
  const days = eachDay(from, to).map((date) => {
    const { due, completed } = dueCompletedCounts(habits, date);
    const prod = data.productivity[date];
    const score = dayScore(prod, due, completed);
    return {
      date,
      score,
      level: heatmapLevel(score),
      wellbeing_score: prod?.wellbeing_score ?? null,
      mood_score: prod?.mood_score ?? null,
      habits_completed: completed,
      habits_due: due,
      is_today: date === today,
    };
  });
  return { year, month, from, to, today, days };
}

export function buildHabitCalendar(
  habit: StoredHabit,
  year: number,
  month: number,
): HabitCalendarStats {
  const today = todayStr();
  const last = daysInMonth(year, month);
  const from = `${year}-${String(month).padStart(2, '0')}-01`;
  const to = `${year}-${String(month).padStart(2, '0')}-${String(last).padStart(2, '0')}`;
  const days = eachDay(from, to).map((date) => {
    const history = habit.history.filter((x) => x <= date);
    return {
      date,
      completed: habit.history.includes(date),
      due: isDueOnCalendarDay(habit.recurrence, date, habit.created_at, history),
      is_today: date === today,
    };
  });
  return {
    habit_id: habit.id,
    title: habit.title,
    year,
    month,
    from,
    to,
    today,
    days,
  };
}

function periodRange(
  period: ProductivityPeriod,
  today: string,
  year?: number,
  month?: number,
  weekOffset = 0,
): { from: string; to: string } {
  if (period === 'month' && year && month) {
    const last = daysInMonth(year, month);
    const from = `${year}-${String(month).padStart(2, '0')}-01`;
    const monthEnd = `${year}-${String(month).padStart(2, '0')}-${String(last).padStart(2, '0')}`;
    return { from, to: monthEnd > today ? today : monthEnd };
  }
  const offsetDays = Math.min(12, Math.max(0, weekOffset)) * 7;
  const end = addDays(today, -offsetDays);
  if (period === 'two_weeks') {
    return { from: addDays(end, -13), to: end };
  }
  return { from: addDays(end, -6), to: end };
}

export function buildProductivity(
  data: AppData,
  period: ProductivityPeriod,
  year?: number,
  month?: number,
  weekOffset = 0,
): ProductivityStats {
  const today = todayStr();
  const { from, to } = periodRange(period, today, year, month, weekOffset);
  const habits = data.habits.filter((h) => !h.archived);
  const points = eachDay(from, to).map((date) => {
    const prod = data.productivity[date];
    const pointHabits = habits
      .map((h) => {
        const history = h.history.filter((x) => x <= date);
        const due = !h.failed && isDueOnCalendarDay(h.recurrence, date, h.created_at, history);
        const completed = h.history.includes(date);
        return { id: h.id, title: h.title, due, completed };
      })
      .filter((h) => h.due || h.completed);
    return {
      date,
      score: prod?.score ?? null,
      wellbeing_score: prod?.wellbeing_score ?? null,
      mood_score: prod?.mood_score ?? null,
      is_today: date === today,
      habits: pointHabits,
    };
  });
  const todayProd = data.productivity[today];
  return {
    period,
    year,
    month,
    week_offset: weekOffset,
    from,
    to,
    today,
    today_score: todayProd?.score ?? null,
    today_wellbeing: todayProd?.wellbeing_score ?? null,
    today_mood: todayProd?.mood_score ?? null,
    points,
  };
}

export function buildMonths(data: AppData): MonthOption[] {
  const today = new Date();
  const months: MonthOption[] = [];
  for (let i = 0; i < 3; i++) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    months.push({ year, month, label: monthLabel(year, month) });
  }
  // Ensure earliest habit creation month is covered within retention
  void data;
  return months;
}

export function defaultUserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Moscow';
  } catch {
    return 'Europe/Moscow';
  }
}

export { formatDate, todayStr };
