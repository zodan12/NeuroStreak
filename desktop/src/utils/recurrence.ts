import type { HabitRecurrence, RecurrenceKind } from '@shared/types';

export const DEFAULT_RECURRENCE: HabitRecurrence = { kind: 'daily' };

export const WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const;

export const RECURRENCE_KIND_OPTIONS: {
  kind: RecurrenceKind;
  title: string;
  hint: string;
}[] = [
  { kind: 'daily', title: 'Ежедневно', hint: 'Каждый день без исключений' },
  {
    kind: 'weekly_fixed',
    title: 'Дни недели',
    hint: 'Например: Пн, Ср, Пт',
  },
  {
    kind: 'monthly_fixed',
    title: 'Дни месяца',
    hint: 'Например: 1-го и 15-го числа',
  },
  {
    kind: 'interval',
    title: 'Интервал',
    hint: 'Через день, каждые 3 дня и т.д.',
  },
  {
    kind: 'weekly_quota',
    title: 'Норма в неделю',
    hint: '1–7 раз за 7 дней от даты создания',
  },
];

export function recurrenceForKind(kind: RecurrenceKind): HabitRecurrence {
  switch (kind) {
    case 'daily':
      return { kind: 'daily' };
    case 'weekly_fixed':
      return { kind: 'weekly_fixed', week_days: [1, 3, 5] };
    case 'monthly_fixed':
      return { kind: 'monthly_fixed', month_days: [1, 15] };
    case 'interval':
      return { kind: 'interval', interval_days: 2, interval_shift: true };
    case 'weekly_quota':
      return { kind: 'weekly_quota', weekly_target: 3 };
    default:
      return DEFAULT_RECURRENCE;
  }
}

export function isRecurrenceValid(r: HabitRecurrence): boolean {
  switch (r.kind) {
    case 'daily':
      return true;
    case 'weekly_fixed':
      return (r.week_days?.length ?? 0) > 0;
    case 'monthly_fixed':
      return (r.month_days?.length ?? 0) > 0;
    case 'interval': {
      const n = r.interval_days ?? 0;
      return n >= 1 && n <= 365;
    }
    case 'weekly_quota': {
      const t = r.weekly_target ?? 0;
      return t >= 1 && t <= 7;
    }
    default:
      return false;
  }
}

export function toggleWeekDay(days: number[], day: number): number[] {
  const set = new Set(days);
  if (set.has(day)) {
    set.delete(day);
  } else {
    set.add(day);
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function toggleMonthDay(days: number[], day: number): number[] {
  return toggleWeekDay(days, day);
}

export function recurrencePreview(r: HabitRecurrence): string {
  switch (r.kind) {
    case 'daily':
      return 'Ежедневно';
    case 'weekly_fixed': {
      const days = r.week_days ?? [];
      if (days.length === 0) return 'Выберите дни недели';
      return days.map((d) => WEEKDAY_LABELS[d - 1] ?? String(d)).join(', ');
    }
    case 'monthly_fixed': {
      const days = r.month_days ?? [];
      if (days.length === 0) return 'Выберите числа';
      return days.map((d) => `${d}-го`).join(', ');
    }
    case 'interval': {
      const n = r.interval_days ?? 2;
      if (n === 1) return 'Каждый день';
      if (n === 2) return 'Через день';
      const base = `Каждые ${n} дн.`;
      return r.interval_shift ? `${base} · сдвиг после выполнения` : base;
    }
    case 'weekly_quota': {
      const t = r.weekly_target ?? 3;
      return `${t} ${timesWord(t)} за 7 дней от создания`;
    }
    default:
      return '';
  }
}

function timesWord(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'раз';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'раза';
  return 'раз';
}
