import { useEffect, useId, useMemo, useRef, useState, type MouseEvent } from 'react';
import type { Habit, UpdateHabitWidgetProgressRequest } from '@/types';
import { isTimerSessionActive } from '@/utils/timerSession';

interface HabitTrackingWidgetProps {
  habit: Habit;
  onAction: (id: string, data: UpdateHabitWidgetProgressRequest) => Promise<void>;
  onOpenFlexibleTimer?: (habit: Habit) => void;
  onOpenTimerSettings?: (habit: Habit) => void;
  onOpenTimerSession?: (habit: Habit) => void;
}

function formatTimerSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function TimerDoneCheck({ animate }: { animate: boolean }) {
  const uid = useId();
  const gradId = `timer-check-grad-${uid}`;
  const glowId = `timer-check-glow-${uid}`;

  return (
    <span className={`habit-widget__check ${animate ? 'habit-widget__check--animate' : ''}`} aria-hidden>
      <svg width={24} height={24} viewBox="0 0 24 24" fill="none" className="habit-widget__check-svg">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00d4ff" />
            <stop offset="55%" stopColor="#00e8b0" />
            <stop offset="100%" stopColor="#50e8a8" />
          </linearGradient>
          <filter id={glowId} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="1.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          className="habit-widget__check-path habit-widget__check-path--glow"
          d="M5 12.5 9.5 17 19 7"
          stroke={`url(#${gradId})`}
          strokeWidth={3.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={100}
        />
        <path
          className="habit-widget__check-path"
          d="M5 12.5 9.5 17 19 7"
          stroke={`url(#${gradId})`}
          strokeWidth={3.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={100}
          filter={`url(#${glowId})`}
        />
      </svg>
    </span>
  );
}

export function HabitTrackingWidget({ habit, onAction, onOpenFlexibleTimer, onOpenTimerSettings, onOpenTimerSession }: HabitTrackingWidgetProps) {
  const widget = habit.widget_today;
  const config = habit.widget_config;
  const [now, setNow] = useState(Date.now());
  const wasCompleteRef = useRef(false);
  const [checkAnimate, setCheckAnimate] = useState(false);
  const [timerReveal, setTimerReveal] = useState(false);
  const wasRunningRef = useRef(false);

  useEffect(() => {
    if (!widget?.running) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [widget?.running]);

  const isPureTimer = config.kind === 'timer';
  const isCombo = config.kind === 'counter_timer';

  useEffect(() => {
    if (!widget?.running || habit.completed_today) return;

    let remaining = 0;
    if (isPureTimer) {
      const startedMs = widget.timer_started_at ? Date.parse(widget.timer_started_at) : Number.NaN;
      const extraSeconds = widget.running && Number.isFinite(startedMs)
        ? Math.max(0, Math.floor((Date.now() - startedMs) / 1000))
        : 0;
      remaining = widget.target - (widget.current_value + extraSeconds);
    } else if (isCombo) {
      const sessionTarget = widget.session_target || config.timer_target || 0;
      const startedMs = widget.timer_started_at ? Date.parse(widget.timer_started_at) : Number.NaN;
      if (!Number.isFinite(startedMs) || sessionTarget <= 0) return;
      const elapsed = Math.max(0, Math.floor((Date.now() - startedMs) / 1000));
      remaining = sessionTarget - elapsed;
    } else {
      return;
    }

    if (remaining <= 0) {
      void onAction(habit.id, { action: 'sync' });
      return;
    }
    const id = window.setTimeout(() => {
      void onAction(habit.id, { action: 'sync' });
    }, remaining * 1000);
    return () => window.clearTimeout(id);
  }, [config.timer_target, habit.completed_today, habit.id, isCombo, isPureTimer, onAction, widget]);

  const timerState = useMemo(() => {
    if (!widget || !isPureTimer) return null;
    const startedMs = widget.timer_started_at ? Date.parse(widget.timer_started_at) : Number.NaN;
    const extraSeconds = widget.running && Number.isFinite(startedMs)
      ? Math.max(0, Math.floor((now - startedMs) / 1000))
      : 0;
    const effective = widget.current_value + extraSeconds;
    const remaining = Math.max(0, widget.target - effective);
    const isComplete = widget.target_reached || remaining <= 0;
    return {
      display: formatTimerSeconds(remaining),
      isComplete,
    };
  }, [isPureTimer, now, widget]);

  const comboState = useMemo(() => {
    if (!widget || !isCombo) return null;
    const sessionsDone = Math.min(widget.current_value, widget.target);
    const sessionTarget = widget.session_target || config.timer_target || 0;
    let sessionRemaining = 0;
    if (widget.running && sessionTarget > 0) {
      const startedMs = widget.timer_started_at ? Date.parse(widget.timer_started_at) : Number.NaN;
      const elapsed = Number.isFinite(startedMs)
        ? Math.max(0, Math.floor((now - startedMs) / 1000))
        : 0;
      sessionRemaining = Math.max(0, sessionTarget - elapsed);
    } else if (!widget.running && (widget.session_target ?? 0) > 0) {
      sessionRemaining = widget.session_target ?? 0;
    }
    const sessionPaused = !widget.running && (widget.session_target ?? 0) > 0;
    return {
      counterDisplay: `${sessionsDone}/${widget.target}`,
      sessionDisplay: formatTimerSeconds(sessionRemaining),
      allSessionsDone: widget.target_reached,
      sessionRunning: widget.running,
      sessionPaused,
      sessionActive: widget.running || sessionPaused,
    };
  }, [config.timer_target, isCombo, now, widget]);

  useEffect(() => {
    wasCompleteRef.current = false;
    setCheckAnimate(false);
    setTimerReveal(false);
    wasRunningRef.current = false;
  }, [habit.id]);

  useEffect(() => {
    if (!comboState?.allSessionsDone) return;
    if (!wasCompleteRef.current) {
      setCheckAnimate(true);
    }
    wasCompleteRef.current = true;
  }, [comboState?.allSessionsDone]);

  useEffect(() => {
    if (!timerState?.isComplete) return;
    if (!wasCompleteRef.current) {
      setCheckAnimate(true);
    }
    wasCompleteRef.current = true;
  }, [timerState?.isComplete]);

  useEffect(() => {
    if (!comboState?.sessionRunning && !comboState?.sessionPaused) {
      if (wasRunningRef.current) {
        setTimerReveal(false);
      }
      wasRunningRef.current = false;
      return;
    }
    if (!wasRunningRef.current) {
      setTimerReveal(true);
    }
    wasRunningRef.current = comboState.sessionRunning;
  }, [comboState?.sessionPaused, comboState?.sessionRunning]);

  const openTimerFromCard = (e: MouseEvent) => {
    e.stopPropagation();
    if (habit.failed) return;
    if (isTimerSessionActive(habit)) {
      onOpenTimerSession?.(habit);
      return;
    }
    if (isCombo && config.timer_mode === 'flexible') {
      onOpenFlexibleTimer?.(habit);
      return;
    }
    onOpenTimerSettings?.(habit);
  };

  if (!widget || config.kind === 'none' || !habit.due_today || habit.failed) return null;

  if (config.kind === 'counter') {
    const display = `${Math.min(widget.effective_value, widget.target)}/${widget.target}`;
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

  if (isCombo && comboState) {
    const showSessionTimer = comboState.sessionActive || timerReveal;
    return (
      <div className="habit-widget-combo">
        <button
          type="button"
          className={`habit-widget habit-widget--counter ${comboState.allSessionsDone ? 'habit-widget--done' : ''}`}
          disabled={comboState.allSessionsDone || comboState.sessionActive}
          onClick={(e) => {
            e.stopPropagation();
            if (comboState.allSessionsDone || comboState.sessionActive) return;
            if (config.timer_mode === 'flexible') {
              onOpenFlexibleTimer?.(habit);
              return;
            }
            setTimerReveal(true);
            void onAction(habit.id, { action: 'start' });
          }}
        >
          {comboState.allSessionsDone ? <TimerDoneCheck animate={checkAnimate} /> : comboState.counterDisplay}
        </button>
        {showSessionTimer && !comboState.allSessionsDone && (
          <button
            type="button"
            className={`habit-widget habit-widget--timer habit-widget--timer-display habit-widget--timer-reveal ${comboState.sessionRunning ? 'habit-widget--running' : ''} ${comboState.sessionPaused ? 'habit-widget--paused' : ''}`}
            aria-label={`Осталось ${comboState.sessionDisplay}. ${comboState.sessionActive ? 'Открыть таймер' : 'Настроить таймер'}`}
            onClick={openTimerFromCard}
          >
            {comboState.sessionDisplay}
          </button>
        )}
      </div>
    );
  }

  const display = timerState?.display ?? null;
  const isComplete = timerState?.isComplete ?? false;
  const pureSessionActive = widget.running || (widget.current_value > 0 && !isComplete);

  if (!pureSessionActive && !isComplete) return null;

  return (
    <button
      type="button"
      className={`habit-widget habit-widget--timer habit-widget--timer-display ${widget.running ? 'habit-widget--running' : ''} ${!widget.running && widget.current_value > 0 ? 'habit-widget--paused' : ''} ${isComplete ? 'habit-widget--timer-complete' : ''}`}
      aria-label={isComplete ? 'Таймер завершён' : `Осталось ${display}. Открыть таймер`}
      onClick={openTimerFromCard}
    >
      {isComplete ? <TimerDoneCheck animate={checkAnimate} /> : display}
    </button>
  );
}
