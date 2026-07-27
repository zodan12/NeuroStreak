import type { HabitWidgetConfig, HabitWidgetToday, UpdateHabitWidgetProgressRequest } from '@shared/types';
import { todayStr } from './dates';
import type { StoredHabit, WidgetDayProgress } from './types';

function emptyProgress(): WidgetDayProgress {
  return { current_value: 0, running: false, timer_started_at: null, session_target: null };
}

export function getOrCreateProgress(habit: StoredHabit, date: string): WidgetDayProgress {
  if (!habit.widget_progress[date]) {
    habit.widget_progress[date] = emptyProgress();
  }
  return habit.widget_progress[date];
}

function effectiveTimerValue(p: WidgetDayProgress, now = Date.now()): number {
  let v = p.current_value;
  if (p.running && p.timer_started_at) {
    const started = Date.parse(p.timer_started_at);
    if (!Number.isNaN(started)) {
      v += Math.max(0, Math.floor((now - started) / 1000));
    }
  }
  return v;
}

export function buildWidgetToday(habit: StoredHabit, date = todayStr()): HabitWidgetToday | null {
  const cfg = habit.widget_config;
  if (!cfg || cfg.kind === 'none') return null;
  const p = habit.widget_progress[date] ?? emptyProgress();
  const target =
    cfg.kind === 'timer'
      ? cfg.timer_target ?? 0
      : cfg.target ?? 0;
  const effective =
    cfg.kind === 'timer' || cfg.kind === 'counter_timer'
      ? effectiveTimerValue(p)
      : p.current_value;
  const sessionTarget = p.session_target ?? undefined;
  const reached =
    cfg.kind === 'counter'
      ? effective >= target && target > 0
      : cfg.kind === 'timer'
        ? effective >= target && target > 0
        : effective >= target && target > 0;

  return {
    date,
    current_value: p.current_value,
    effective_value: effective,
    target,
    remaining_value: Math.max(0, target - effective),
    running: p.running,
    timer_started_at: p.timer_started_at ?? undefined,
    target_reached: reached,
    session_target: sessionTarget,
  };
}

export function widgetDayComplete(habit: StoredHabit, date = todayStr()): boolean {
  const today = buildWidgetToday(habit, date);
  if (!today) return false;
  return today.target_reached;
}

export function applyWidgetAction(
  habit: StoredHabit,
  req: UpdateHabitWidgetProgressRequest,
  date = todayStr(),
): void {
  const cfg = habit.widget_config;
  if (!cfg || cfg.kind === 'none' || habit.failed) {
    throw new Error('Виджет недоступен');
  }
  const p = getOrCreateProgress(habit, date);
  const nowIso = new Date().toISOString();

  switch (req.action) {
    case 'increment': {
      if (cfg.kind !== 'counter' && cfg.kind !== 'counter_timer') {
        throw new Error('Инкремент только для счётчика');
      }
      p.current_value += req.delta ?? 1;
      break;
    }
    case 'start': {
      if (cfg.kind === 'timer') {
        if (p.running) return;
        p.running = true;
        p.timer_started_at = nowIso;
      } else if (cfg.kind === 'counter_timer') {
        if (p.running) return;
        const target = cfg.target ?? 0;
        if (target > 0 && p.current_value >= target) {
          throw new Error('Цель на сегодня уже достигнута');
        }
        const mode = cfg.timer_mode ?? 'fixed';
        if (mode === 'flexible') {
          const st = req.session_target;
          if (!st || st <= 0) throw new Error('Укажите длительность сессии');
          p.session_target = st;
        } else {
          p.session_target = cfg.timer_target ?? null;
        }
        p.running = true;
        p.timer_started_at = nowIso;
      } else {
        throw new Error('Старт только для таймера');
      }
      break;
    }
    case 'stop': {
      if (!p.running || !p.timer_started_at) {
        p.running = false;
        p.timer_started_at = null;
        return;
      }
      const elapsed = Math.max(0, Math.floor((Date.now() - Date.parse(p.timer_started_at)) / 1000));
      if (cfg.kind === 'timer') {
        p.current_value += elapsed;
      } else if (cfg.kind === 'counter_timer') {
        const sessionTarget = p.session_target ?? cfg.timer_target ?? 0;
        if (sessionTarget > 0 && elapsed >= sessionTarget) {
          p.current_value += 1;
        }
      }
      p.running = false;
      p.timer_started_at = null;
      p.session_target = null;
      break;
    }
    case 'cancel': {
      p.running = false;
      p.timer_started_at = null;
      p.session_target = null;
      break;
    }
    case 'sync': {
      if (!p.running || !p.timer_started_at) return;
      const elapsed = Math.max(0, Math.floor((Date.now() - Date.parse(p.timer_started_at)) / 1000));
      if (cfg.kind === 'timer') {
        const target = cfg.timer_target ?? 0;
        if (target > 0 && p.current_value + elapsed >= target) {
          p.current_value = Math.max(p.current_value, target);
          p.running = false;
          p.timer_started_at = null;
        }
      } else if (cfg.kind === 'counter_timer') {
        const sessionTarget = p.session_target ?? cfg.timer_target ?? 0;
        if (sessionTarget > 0 && elapsed >= sessionTarget) {
          p.current_value += 1;
          p.running = false;
          p.timer_started_at = null;
          p.session_target = null;
        }
      }
      break;
    }
    default:
      break;
  }
}

export function normalizeWidgetConfig(cfg?: HabitWidgetConfig): HabitWidgetConfig {
  if (!cfg) return { kind: 'none' };
  return {
    kind: cfg.kind,
    target: cfg.target,
    timer_target: cfg.timer_target,
    timer_mode: cfg.timer_mode,
  };
}
