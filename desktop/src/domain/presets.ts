import type { HabitPreset } from '@shared/types';

export const HABIT_PRESETS: HabitPreset[] = [
  { id: 'morning-meditation', title: 'Утренняя медитация', total_days: 66, recurrence: { kind: 'daily' } },
  {
    id: 'water-8',
    title: 'Вода 8 стаканов',
    total_days: 66,
    recurrence: { kind: 'daily' },
    widget_config: { kind: 'counter', target: 8 },
  },
  {
    id: 'reading-30',
    title: 'Чтение 30 мин',
    total_days: 66,
    recurrence: { kind: 'daily' },
    widget_config: { kind: 'timer', timer_target: 1800 },
  },
  { id: 'exercise', title: 'Зарядка', total_days: 66, recurrence: { kind: 'daily' } },
  {
    id: 'walk-10000',
    title: 'Прогулка 10 000 шагов',
    total_days: 66,
    recurrence: { kind: 'daily' },
    widget_config: { kind: 'counter', target: 10 },
  },
  { id: 'gratitude', title: 'Дневник благодарности', total_days: 66, recurrence: { kind: 'daily' } },
  { id: 'early-rise', title: 'Ранний подъём', total_days: 66, recurrence: { kind: 'daily' } },
  { id: 'no-socials', title: 'Без соцсетей', total_days: 30, recurrence: { kind: 'daily' } },
  { id: 'sleep', title: 'Здоровый сон', total_days: 66, recurrence: { kind: 'daily' } },
  {
    id: 'language',
    title: 'Изучение языка',
    total_days: 66,
    recurrence: { kind: 'daily', weekly_target: 5 },
  },
];
