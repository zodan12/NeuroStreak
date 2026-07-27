import type { Habit } from '@/types';

export function isTimerSessionActive(habit: Habit): boolean {
  const widget = habit.widget_today;
  const cfg = habit.widget_config;
  if (!widget || habit.failed || widget.target_reached) return false;

  if (cfg.kind === 'timer') {
    return widget.running || widget.current_value > 0;
  }

  if (cfg.kind === 'counter_timer') {
    return widget.running || (widget.session_target ?? 0) > 0;
  }

  return false;
}
