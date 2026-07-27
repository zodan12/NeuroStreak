import { useEffect, useMemo, useState } from 'react';
import type { Habit, UpdateHabitWidgetProgressRequest } from '@/types';
import { showLifeRestoreToast } from '@/utils/toast';
import { HabitLivesControl } from './HabitLivesControl';
import { HabitTrackingWidget } from './HabitTrackingWidget';
import './HabitCard.css';

const WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const;
const WEEKDAY_WHEEL_RADIUS = 3;

interface WeekdayWheelSlot {
  key: string;
  offset: number;
  date: Date;
  label: string;
  isoWeekday: number;
}

function buildWeekdayWheel(today: Date): WeekdayWheelSlot[] {
  const slots: WeekdayWheelSlot[] = [];
  for (let offset = -WEEKDAY_WHEEL_RADIUS; offset <= WEEKDAY_WHEEL_RADIUS; offset += 1) {
    const date = addLocalDays(today, offset);
    const isoWeekday = isoWeekdayFromDate(date);
    slots.push({
      key: date.toISOString().slice(0, 10),
      offset,
      date,
      label: WEEKDAY_LABELS[isoWeekday - 1],
      isoWeekday,
    });
  }
  return slots;
}

function trackingWindowStart(habit: Habit, today: Date): Date {
  if (habit.recurrence.kind === 'weekly_quota' && habit.created_at) {
    const anchor = startOfLocalDay(new Date(`${habit.created_at}T12:00:00`));
    const daysSince = Math.floor((today.getTime() - anchor.getTime()) / 86_400_000);
    if (daysSince < 0) return today;
    return addLocalDays(anchor, Math.floor(daysSince / 7) * 7);
  }
  const wd = isoWeekdayFromDate(today);
  return addLocalDays(today, -(wd - 1));
}

function isDateCompleted(habit: Habit, date: Date, today: Date, completedDays: Set<number>): boolean {
  if (date > today) return false;
  if (date < trackingWindowStart(habit, today)) return false;
  return completedDays.has(isoWeekdayFromDate(date));
}

function isDateSelected(
  habit: Habit,
  isoWeekday: number,
  selectedDays: Set<number>,
  quotaPeriodDays: Set<number>,
): boolean {
  if (habit.recurrence.kind === 'weekly_quota') {
    return quotaPeriodDays.has(isoWeekday);
  }
  return selectedDays.has(isoWeekday);
}

function selectedWeekdays(habit: Habit): Set<number> {
  const rec = habit.recurrence;
  if (rec.kind === 'daily') return new Set([1, 2, 3, 4, 5, 6, 7]);
  if (rec.kind === 'weekly_fixed') return new Set(rec.week_days ?? []);
  return new Set();
}

function quotaPeriodWeekdays(createdAt: string): Set<number> {
  const anchor = startOfLocalDay(new Date(`${createdAt}T12:00:00`));
  const today = startOfLocalDay(new Date());
  const daysSince = Math.floor((today.getTime() - anchor.getTime()) / 86_400_000);
  if (daysSince < 0) return new Set();

  const periodStart = addLocalDays(anchor, Math.floor(daysSince / 7) * 7);
  const periodEnd = addLocalDays(periodStart, 6);
  const out = new Set<number>();
  for (let d = periodStart; d <= periodEnd; d = addLocalDays(d, 1)) {
    out.add(isoWeekdayFromDate(d));
  }
  return out;
}

function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addLocalDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

function isoWeekdayFromDate(d: Date): number {
  const js = d.getDay();
  return js === 0 ? 7 : js;
}

interface HabitCardProps {
  habit: Habit;
  onOpen: (id: string) => void;
  onOpenCalendar: (habit: Habit) => void;
  onWidgetAction: (id: string, data: UpdateHabitWidgetProgressRequest) => Promise<void>;
  onOpenFlexibleTimer?: (habit: Habit) => void;
  onOpenTimerSettings?: (habit: Habit) => void;
  onOpenTimerSession?: (habit: Habit) => void;
  appearIndex?: number;
}

export function HabitCard({ habit, onOpen, onOpenCalendar, onWidgetAction, onOpenFlexibleTimer, onOpenTimerSettings, onOpenTimerSession, appearIndex = 0 }: HabitCardProps) {
  const fillPercent = !habit.failed ? habit.percent : 0;
  const today = useMemo(() => startOfLocalDay(new Date()), []);
  const weekdayWheel = useMemo(() => buildWeekdayWheel(today), [today]);
  const selectedDays = selectedWeekdays(habit);
  const completedDays = new Set(habit.week_completed_days ?? []);
  const quotaPeriodDays = habit.recurrence.kind === 'weekly_quota' && habit.created_at
    ? quotaPeriodWeekdays(habit.created_at)
    : new Set<number>();

  const cardDelayMs = Math.min(appearIndex, 6) * 80;

  const [animated, setAnimated] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => setAnimated(fillPercent), 60 + cardDelayMs);
    return () => window.clearTimeout(id);
  }, [fillPercent, cardDelayMs]);

  return (
    <article
      className={`habit-card glass-surface glass-appear${habit.failed ? ' habit-card--no-lives' : habit.lives === 0 ? ' habit-card--lives-zero' : ''}`}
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
        <div className="habit-card__tools">
          {!habit.failed && (
            <HabitTrackingWidget
              habit={habit}
              onAction={onWidgetAction}
              onOpenFlexibleTimer={onOpenFlexibleTimer}
              onOpenTimerSettings={onOpenTimerSettings}
              onOpenTimerSession={onOpenTimerSession}
            />
          )}
          <HabitLivesControl
            lives={habit.lives}
            lifeRestore={habit.life_restore}
            size={18}
            onRestoreInfo={() => {
              const r = habit.life_restore;
              if (r?.active) {
                showLifeRestoreToast(r.days, r.hours, r.minutes);
              }
            }}
          />
        </div>
      </div>

      {habit.recurrence_label && habit.recurrence?.kind !== 'daily' && (
        <p className="habit-card__recurrence">{habit.recurrence_label}</p>
      )}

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
        <button
          type="button"
          className="habit-card__weekdays habit-card__weekdays-wheel"
          aria-label="Календарь выполнения привычки"
          onClick={(e) => {
            e.stopPropagation();
            onOpenCalendar(habit);
          }}
        >
          {weekdayWheel.map((slot) => {
            const distance = Math.abs(slot.offset);
            const isToday = slot.offset === 0;
            const isCompleted = isDateCompleted(habit, slot.date, today, completedDays);
            const isSelected = isDateSelected(habit, slot.isoWeekday, selectedDays, quotaPeriodDays);
            return (
              <span key={slot.key} className="habit-card__weekday-slot">
                <span
                  className={[
                    'habit-card__weekday',
                    `habit-card__weekday--dist-${distance}`,
                    isCompleted ? 'habit-card__weekday--completed' : '',
                    isToday && !isCompleted ? 'habit-card__weekday--today' : '',
                    isSelected && !isCompleted ? 'habit-card__weekday--selected' : '',
                  ].filter(Boolean).join(' ')}
                >
                  {slot.label}
                </span>
              </span>
            );
          })}
        </button>
        <span className="habit-card__percent">{fillPercent}%</span>
      </div>
    </article>
  );
}
