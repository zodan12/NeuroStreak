import type { HabitRecurrence } from '@shared/types';
import { addDays, daysBetween, isoWeekday, monthDay } from './dates';

export function quotaPeriodBounds(anchor: string, day: string): { start: string; end: string } {
  const idx = Math.floor(daysBetween(anchor, day) / 7);
  const start = addDays(anchor, idx * 7);
  return { start, end: addDays(start, 6) };
}

function uniqueCompletionsInPeriod(history: string[], start: string, end: string): number {
  const set = new Set<string>();
  for (const h of history) {
    if (h >= start && h <= end) set.add(h);
  }
  return set.size;
}

export function isDueOnCalendarDay(
  recurrence: HabitRecurrence,
  day: string,
  createdAt: string,
  history: string[],
): boolean {
  if (day < createdAt) return false;
  const kind = recurrence.kind || 'daily';

  switch (kind) {
    case 'daily':
      return true;
    case 'weekly_fixed': {
      const days = recurrence.week_days ?? [];
      return days.includes(isoWeekday(day));
    }
    case 'monthly_fixed': {
      const days = recurrence.month_days ?? [];
      return days.includes(monthDay(day));
    }
    case 'interval': {
      const n = Math.max(1, recurrence.interval_days ?? 1);
      if (recurrence.interval_shift && history.length > 0) {
        const latest = [...history].sort().slice(-1)[0]!;
        return day === addDays(latest, n);
      }
      return daysBetween(createdAt, day) % n === 0;
    }
    case 'weekly_quota': {
      if (history.includes(day)) return true;
      const target = Math.max(1, recurrence.weekly_target ?? 1);
      const { start, end } = quotaPeriodBounds(createdAt, day);
      const done = uniqueCompletionsInPeriod(history, start, end);
      return done < target;
    }
    default:
      return true;
  }
}

export function recurrenceLabel(r: HabitRecurrence): string {
  switch (r.kind) {
    case 'daily':
      return 'Каждый день';
    case 'weekly_fixed': {
      const map: Record<number, string> = {
        1: 'пн', 2: 'вт', 3: 'ср', 4: 'чт', 5: 'пт', 6: 'сб', 7: 'вс',
      };
      const days = (r.week_days ?? []).map((d) => map[d] ?? String(d)).join(', ');
      return days ? `По дням: ${days}` : 'По выбранным дням недели';
    }
    case 'monthly_fixed': {
      const days = (r.month_days ?? []).join(', ');
      return days ? `Числа месяца: ${days}` : 'По числам месяца';
    }
    case 'interval': {
      const n = r.interval_days ?? 1;
      return r.interval_shift
        ? `Каждые ${n} дн. от последнего выполнения`
        : `Каждые ${n} дн. от создания`;
    }
    case 'weekly_quota':
      return `${r.weekly_target ?? 1} раз(а) за 7 дней`;
    default:
      return 'Каждый день';
  }
}
