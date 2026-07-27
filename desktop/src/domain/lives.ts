import { addDays, eachDay, todayStr } from './dates';
import { isDueOnCalendarDay } from './recurrence';
import type { AppData, StoredAlert, StoredHabit } from './types';

const LIFE_RESTORE_DAYS = 7;
export const MAX_LIVES = 2;

function isCompleted(habit: StoredHabit, day: string): boolean {
  return habit.history.includes(day);
}

/** Restore lives: +1 every 7 days from last_update_date, up to MAX_LIVES. */
export function applyLifeRestores(habit: StoredHabit, today = todayStr()): void {
  if (habit.failed || habit.lives >= MAX_LIVES) return;
  let cursor = habit.last_update_date;
  while (true) {
    const next = addDays(cursor, LIFE_RESTORE_DAYS);
    if (next > today) break;
    habit.lives = Math.min(MAX_LIVES, habit.lives + 1);
    habit.last_update_date = next;
    cursor = next;
    if (habit.lives >= MAX_LIVES) break;
  }
}

export function evaluateMissedDays(data: AppData, today = todayStr()): StoredAlert[] {
  const newAlerts: StoredAlert[] = [];
  const yesterday = addDays(today, -1);

  for (const habit of data.habits) {
    if (habit.failed || habit.archived) continue;
    applyLifeRestores(habit, today);

    if (habit.created_at > yesterday) continue;
    const days = eachDay(habit.created_at, yesterday);
    for (const day of days) {
      if (habit.life_evaluations[day] !== undefined) continue;

      const historyUpTo = habit.history.filter((h) => h <= day);
      const due = isDueOnCalendarDay(habit.recurrence, day, habit.created_at, historyUpTo);
      const completed = isCompleted(habit, day);
      let burned = false;

      if (due && !completed) {
        if (data.user.freeze_days > 0) {
          data.user.freeze_days -= 1;
        } else if (habit.lives > 0) {
          habit.lives -= 1;
          habit.last_update_date = day;
          burned = true;
          const alert: StoredAlert = {
            id: data.nextAlertId++,
            habit_id: habit.id,
            title: habit.title,
            message: `Привычка «${habit.title}»: −1 жизнь (осталось ${habit.lives})`,
            read: false,
          };
          data.alerts.push(alert);
          newAlerts.push(alert);
        } else {
          habit.failed = true;
          burned = true;
          const alert: StoredAlert = {
            id: data.nextAlertId++,
            habit_id: habit.id,
            title: habit.title,
            message: `Привычка «${habit.title}» сгорела: пропуск при 0 жизней`,
            read: false,
          };
          data.alerts.push(alert);
          newAlerts.push(alert);
        }
      }

      habit.life_evaluations[day] = burned;
      if (habit.failed) break;
    }
  }

  return newAlerts;
}

export function lifeRestoreInfo(habit: StoredHabit, today = todayStr()) {
  if (habit.failed || habit.lives >= MAX_LIVES) {
    return { active: false, days: 0, hours: 0, minutes: 0 };
  }
  const restoreAt = addDays(habit.last_update_date, LIFE_RESTORE_DAYS);
  if (restoreAt <= today) {
    return { active: true, restore_at: restoreAt, days: 0, hours: 0, minutes: 0 };
  }
  const ms = Date.parse(restoreAt + 'T00:00:00') - Date.now();
  const totalMin = Math.max(0, Math.floor(ms / 60_000));
  return {
    active: true,
    restore_at: restoreAt,
    days: Math.floor(totalMin / (60 * 24)),
    hours: Math.floor((totalMin % (60 * 24)) / 60),
    minutes: totalMin % 60,
  };
}
