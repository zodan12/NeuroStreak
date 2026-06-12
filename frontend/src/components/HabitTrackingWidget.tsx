import { useEffect, useMemo, useState } from 'react';
import type { Habit, UpdateHabitWidgetProgressRequest } from '@/types';

interface HabitTrackingWidgetProps {
  habit: Habit;
  onAction: (id: string, data: UpdateHabitWidgetProgressRequest) => Promise<void>;
}

function formatSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function HabitTrackingWidget({ habit, onAction }: HabitTrackingWidgetProps) {
  const widget = habit.widget_today;
  const config = habit.widget_config;
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!widget?.running) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [widget?.running]);

  useEffect(() => {
    if (!widget?.running || habit.completed_today) return;
    const remaining = widget.target - widget.effective_value;
    if (remaining <= 0) {
      void onAction(habit.id, { action: 'sync' });
      return;
    }
    const id = window.setTimeout(() => {
      void onAction(habit.id, { action: 'sync' });
    }, remaining * 1000);
    return () => window.clearTimeout(id);
  }, [habit.completed_today, habit.id, onAction, widget]);

  const display = useMemo(() => {
    if (!widget || config.kind === 'none') return null;
    if (config.kind === 'counter') {
      return `${Math.min(widget.effective_value, widget.target)}/${widget.target}`;
    }
    const startedMs = widget.timer_started_at ? Date.parse(widget.timer_started_at) : Number.NaN;
    const extraSeconds = widget.running && Number.isFinite(startedMs)
      ? Math.max(0, Math.floor((now - startedMs) / 1000))
      : 0;
    const effective = widget.current_value + extraSeconds;
    const remaining = Math.max(0, widget.target - effective);
    return formatSeconds(remaining);
  }, [config.kind, now, widget]);

  if (!widget || config.kind === 'none' || !habit.due_today) return null;

  if (config.kind === 'counter') {
    return (
      <button
        type="button"
        className={`habit-widget habit-widget--counter ${habit.completed_today ? 'habit-widget--done' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          if (habit.completed_today) return;
          void onAction(habit.id, { action: 'increment', delta: 1 });
        }}
      >
        {display}
      </button>
    );
  }

  return (
    <button
      type="button"
      className={`habit-widget habit-widget--timer ${widget.running ? 'habit-widget--running' : ''} ${habit.completed_today ? 'habit-widget--done' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        if (habit.completed_today) return;
        void onAction(habit.id, { action: widget.running ? 'stop' : 'start' });
      }}
    >
      {display}
    </button>
  );
}
