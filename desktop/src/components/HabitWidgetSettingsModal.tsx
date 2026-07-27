import { useEffect, useMemo, useState } from 'react';
import type { Habit, HabitTimerMode, HabitWidgetConfig, HabitWidgetKind } from '@/types';
import { CloseIcon } from './Icons';
import { TimerCircularProgress } from './TimerCircularProgress';
import {
  TimerWheelPicker,
  secondsToTimerParts,
  timerPartsToSeconds,
} from './TimerWheelPicker';
import './HabitWidgetSettingsModal.css';

export type WidgetSettingsModalMode = 'settings' | 'flexible_session';

interface HabitWidgetSettingsModalProps {
  open: boolean;
  habit: Habit | null;
  saving: boolean;
  mode?: WidgetSettingsModalMode;
  openToTimer?: boolean;
  openInSessionView?: boolean;
  onClose: () => void;
  onSave: (config: HabitWidgetConfig) => Promise<void>;
  onStartSession?: (sessionSeconds: number) => Promise<void>;
  onStopTimer?: () => Promise<void>;
  onCancelTimer?: () => Promise<void>;
  onResumeTimer?: (remainingSeconds: number) => Promise<void>;
  onTimerSync?: () => Promise<void>;
}

const COUNTER_PRESETS = [
  { value: 5, label: '5' },
  { value: 8, label: '8' },
  { value: 10, label: '10' },
] as const;

const TIMER_DEFAULT_SECONDS = 30 * 60;

type WizardStep = 'combo_counter' | 'combo_timer_mode' | 'combo_timer_fixed';

const MODE_OPTIONS: { id: HabitWidgetKind; label: string }[] = [
  { id: 'counter', label: 'Счетчик' },
  { id: 'timer', label: 'Таймер' },
  { id: 'counter_timer', label: 'Счетчик + таймер' },
];

export function HabitWidgetSettingsModal({
  open,
  habit,
  saving,
  mode = 'settings',
  openToTimer = false,
  openInSessionView = false,
  onClose,
  onSave,
  onStartSession,
  onStopTimer,
  onCancelTimer,
  onResumeTimer,
  onTimerSync,
}: HabitWidgetSettingsModalProps) {
  const isFlexibleSession = mode === 'flexible_session';
  const [kind, setKind] = useState<HabitWidgetKind>('counter');
  const [targetInput, setTargetInput] = useState('');
  const [timerHours, setTimerHours] = useState(0);
  const [timerMinutes, setTimerMinutes] = useState(30);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [comboTimerMode, setComboTimerMode] = useState<HabitTimerMode>('fixed');
  const [wizardStep, setWizardStep] = useState<WizardStep>('combo_counter');
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionPaused, setSessionPaused] = useState(false);
  const [sessionTotalSeconds, setSessionTotalSeconds] = useState(0);
  const [pausedRemaining, setPausedRemaining] = useState<number | null>(null);
  const [sessionDismissed, setSessionDismissed] = useState(false);
  const [now, setNow] = useState(Date.now());

  const isTimerMode = !isFlexibleSession && kind === 'timer';
  const isComboMode = !isFlexibleSession && kind === 'counter_timer';
  const isFullWidgetSettings = mode === 'settings' && !openToTimer && !openInSessionView;
  const showTimerConfigurator = isTimerMode || isFlexibleSession || (isComboMode && wizardStep === 'combo_timer_fixed');
  const isTimerPane = !isFullWidgetSettings && showTimerConfigurator;
  const isRunnableTimerPane = !isFullWidgetSettings && (isTimerMode || isFlexibleSession);
  const showModeSelector = !isFlexibleSession && (isFullWidgetSettings || !isTimerMode);

  useEffect(() => {
    if (!open) {
      setSessionActive(false);
      setSessionPaused(false);
      setSessionTotalSeconds(0);
      setPausedRemaining(null);
      setSessionDismissed(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open || !sessionActive || sessionPaused) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open, sessionActive, sessionPaused]);

  const sessionRemaining = useMemo(() => {
    if (!sessionActive || !habit) return sessionTotalSeconds;
    if (sessionPaused && pausedRemaining != null) return pausedRemaining;
    const widget = habit.widget_today;
    if (!widget) return sessionTotalSeconds;
    const isPureTimer = habit.widget_config.kind === 'timer';
    const target = isPureTimer
      ? widget.target
      : (widget.session_target || habit.widget_config.timer_target || sessionTotalSeconds);
    if (!widget.running) {
      if (isPureTimer) return Math.max(0, widget.target - widget.current_value);
      return pausedRemaining ?? widget.session_target ?? sessionTotalSeconds;
    }
    const startedMs = widget.timer_started_at ? Date.parse(widget.timer_started_at) : Number.NaN;
    if (!Number.isFinite(startedMs)) return sessionTotalSeconds;
    const elapsed = Math.max(0, Math.floor((now - startedMs) / 1000));
    if (isPureTimer) {
      return Math.max(0, widget.target - (widget.current_value + elapsed));
    }
    return Math.max(0, target - elapsed);
  }, [habit, now, pausedRemaining, sessionActive, sessionPaused, sessionTotalSeconds]);

  useEffect(() => {
    if (!sessionActive || sessionPaused || sessionRemaining > 0 || !onTimerSync) return;
    void onTimerSync().then(() => {
      setSessionActive(false);
      onClose();
    });
  }, [onClose, onTimerSync, sessionActive, sessionPaused, sessionRemaining]);

  useEffect(() => {
    if (!open || !habit || !isRunnableTimerPane || sessionDismissed || isFullWidgetSettings) return;
    const widget = habit.widget_today;
    if (!widget) return;

    const isPureTimer = habit.widget_config.kind === 'timer';
    const isRunning = widget.running;
    const isPaused = isPureTimer
      ? !widget.running && widget.current_value > 0 && !widget.target_reached
      : !widget.running && (widget.session_target ?? 0) > 0 && !widget.target_reached;

    if (!isRunning && !isPaused) return;
    if (!openInSessionView && !sessionActive) return;

    const total = isPureTimer
      ? widget.target
      : isRunning
        ? (widget.session_target || habit.widget_config.timer_target || TIMER_DEFAULT_SECONDS)
        : (habit.widget_config.timer_target || widget.session_target || TIMER_DEFAULT_SECONDS);

    setSessionTotalSeconds(total);
    setSessionActive(true);
    setSessionPaused(isPaused);
    if (isPaused) {
      const remaining = isPureTimer
        ? Math.max(0, widget.target - widget.current_value)
        : (widget.session_target ?? 0);
      setPausedRemaining(remaining);
    } else {
      setPausedRemaining(null);
    }
  }, [habit, isFullWidgetSettings, isRunnableTimerPane, open, openInSessionView, sessionActive, sessionDismissed]);

  useEffect(() => {
    if (!open || !habit) return;
    if (isFlexibleSession) {
      const parts = secondsToTimerParts(TIMER_DEFAULT_SECONDS);
      setTimerHours(parts.hours);
      setTimerMinutes(parts.minutes);
      setTimerSeconds(parts.seconds);
      return;
    }
    const cfg = habit.widget_config;
    const nextKind: HabitWidgetKind = cfg.kind === 'none' ? 'counter' : cfg.kind;
    setKind(nextKind);
    setComboTimerMode(cfg.timer_mode === 'flexible' ? 'flexible' : 'fixed');
    if (openToTimer && cfg.kind === 'counter_timer') {
      setWizardStep('combo_timer_fixed');
    } else {
      setWizardStep('combo_counter');
    }
    if (cfg.kind === 'timer' || cfg.kind === 'counter_timer') {
      const timerSecs = cfg.kind === 'timer'
        ? (cfg.target || TIMER_DEFAULT_SECONDS)
        : (cfg.timer_target || TIMER_DEFAULT_SECONDS);
      const parts = secondsToTimerParts(timerSecs);
      setTimerHours(parts.hours);
      setTimerMinutes(parts.minutes);
      setTimerSeconds(parts.seconds);
    }
    if (cfg.kind === 'counter' || cfg.kind === 'counter_timer') {
      setTargetInput(cfg.target ? String(cfg.target) : '');
    } else {
      setTargetInput('');
    }
  }, [open, habit, isFlexibleSession, openToTimer]);

  const timerTargetSeconds = useMemo(
    () => timerPartsToSeconds(timerHours, timerMinutes, timerSeconds),
    [timerHours, timerMinutes, timerSeconds],
  );

  const counterTarget = useMemo(() => {
    const n = Number.parseInt(targetInput, 10);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return n;
  }, [targetInput]);

  const buildConfig = (): HabitWidgetConfig => {
    if (kind === 'counter') {
      return { kind: 'counter', target: counterTarget };
    }
    if (kind === 'timer') {
      return { kind: 'timer', target: timerTargetSeconds };
    }
    return {
      kind: 'counter_timer',
      target: counterTarget,
      timer_mode: comboTimerMode,
      timer_target: comboTimerMode === 'fixed' ? timerTargetSeconds : undefined,
    };
  };

  const targetInvalid = useMemo(() => {
    if (isFlexibleSession) return timerTargetSeconds <= 0;
    if (kind === 'counter') return counterTarget <= 0;
    if (kind === 'timer') return timerTargetSeconds <= 0;
    if (wizardStep === 'combo_counter') return counterTarget <= 0;
    if (wizardStep === 'combo_timer_fixed') return timerTargetSeconds <= 0;
    return false;
  }, [counterTarget, isFlexibleSession, kind, timerTargetSeconds, wizardStep]);

  if (!open || !habit) return null;

  const saveSettings = async () => {
    await onSave(buildConfig());
  };

  const startFlexibleSession = async () => {
    if (!onStartSession || timerTargetSeconds <= 0) return;
    await onStartSession(timerTargetSeconds);
  };

  const handlePrimary = async () => {
    if (isFlexibleSession) {
      await startFlexibleSession();
      setSessionDismissed(false);
      setSessionTotalSeconds(timerTargetSeconds);
      setSessionActive(true);
      setSessionPaused(false);
      setPausedRemaining(null);
      return;
    }
    if (isComboMode) {
      if (wizardStep === 'combo_counter') {
        setWizardStep('combo_timer_mode');
        return;
      }
      if (wizardStep === 'combo_timer_mode') {
        if (comboTimerMode === 'flexible') {
          await saveSettings();
          return;
        }
        setWizardStep('combo_timer_fixed');
        return;
      }
      await saveSettings();
      return;
    }
    if (isTimerMode) {
      if (isFullWidgetSettings) {
        await saveSettings();
        return;
      }
      await onSave({ kind: 'timer', target: timerTargetSeconds });
      setSessionDismissed(false);
      setSessionTotalSeconds(timerTargetSeconds);
      setSessionActive(true);
      setSessionPaused(false);
      setPausedRemaining(null);
      return;
    }
    await saveSettings();
  };

  const handleDeleteSession = async () => {
    if (onCancelTimer) await onCancelTimer();
    setSessionDismissed(true);
    setSessionActive(false);
    setSessionPaused(false);
    setPausedRemaining(null);
    setSessionTotalSeconds(0);
  };

  const handlePauseToggle = async () => {
    if (sessionPaused) {
      const resumeSeconds = pausedRemaining ?? sessionRemaining;
      if (onResumeTimer && resumeSeconds > 0) await onResumeTimer(resumeSeconds);
      setSessionPaused(false);
      setPausedRemaining(null);
      return;
    }
    setPausedRemaining(sessionRemaining);
    if (onStopTimer) await onStopTimer();
    setSessionPaused(true);
  };

  const handleSelectKind = (next: HabitWidgetKind) => {
    setKind(next);
    if (next === 'counter_timer') {
      setWizardStep('combo_counter');
    }
  };

  const title = sessionActive && isRunnableTimerPane
    ? 'Таймер'
    : isFlexibleSession || (isTimerMode && !isFullWidgetSettings)
      ? 'Установить таймер'
      : isComboMode
        ? wizardStep === 'combo_counter'
          ? 'Счётчик'
          : wizardStep === 'combo_timer_mode'
            ? 'Таймер'
            : 'Длительность таймера'
        : 'Виджет привычки';

  const primaryLabel = saving
    ? (isFlexibleSession || (isTimerMode && !isFullWidgetSettings) ? 'Запуск…' : 'Сохранение…')
    : isFlexibleSession || (isTimerMode && !isFullWidgetSettings)
      ? 'Начать'
      : isComboMode
        ? wizardStep === 'combo_counter' || (wizardStep === 'combo_timer_mode' && comboTimerMode === 'fixed')
          ? 'Далее'
          : 'Сохранить'
        : 'Сохранить';

  return (
    <div className={`widget-settings ${isTimerPane ? 'widget-settings--timer' : ''}`} role="dialog" aria-modal="true" aria-labelledby="widget-settings-title">
      <button type="button" className="widget-settings__backdrop glass-backdrop" onClick={onClose} aria-label="Закрыть" />
      <div className={`widget-settings__sheet glass-modal-sheet glass-sheet-in ${isTimerPane ? 'widget-settings__sheet--timer' : ''}`}>
        <span className="glass-edge" aria-hidden />
        <div className="glass-sheet-content">
          <div className={`widget-settings__header ${isTimerPane ? 'widget-settings__header--timer' : ''}`}>
            <div>
              <h2 id="widget-settings-title" className="glass-title">{title}</h2>
              <p className="widget-settings__subtitle">{habit.title}</p>
            </div>
            {!isTimerPane && (
              <button type="button" className="widget-settings__close glass-pill" onClick={onClose} aria-label="Закрыть">
                <CloseIcon />
              </button>
            )}
          </div>

          {showModeSelector && (
            <div className="widget-settings__modes">
              {MODE_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`widget-settings__mode glass-pill ${kind === option.id ? 'widget-settings__mode--active accent-gradient' : ''}`}
                  onClick={() => handleSelectKind(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}

          {!isFlexibleSession && !isTimerMode && !isComboMode && kind === 'counter' && (
                <div className="widget-settings__target-block">
                  <p className="widget-settings__label">Сколько раз в день</p>
                  <div className="widget-settings__preset-row">
                    {COUNTER_PRESETS.map((preset) => (
                      <button
                        key={preset.value}
                        type="button"
                        className={`glass-segment ${counterTarget === preset.value ? 'glass-segment--active accent-gradient' : ''}`}
                        onClick={() => setTargetInput(String(preset.value))}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <input
                    className="widget-settings__input glass-inset glass-inset--field"
                    inputMode="numeric"
                    placeholder="Например: 10"
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          )}

          {isComboMode && wizardStep === 'combo_counter' && (
            <div className="widget-settings__target-block">
              <p className="widget-settings__label">Сколько раз в день</p>
              <div className="widget-settings__preset-row">
                {COUNTER_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    className={`glass-segment ${counterTarget === preset.value ? 'glass-segment--active accent-gradient' : ''}`}
                    onClick={() => setTargetInput(String(preset.value))}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <input
                className="widget-settings__input glass-inset glass-inset--field"
                inputMode="numeric"
                placeholder="Например: 4"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          )}

          {isComboMode && wizardStep === 'combo_timer_mode' && (
            <div className="widget-settings__timer-mode-block">
              <p className="widget-settings__label">Тип таймера</p>
              <button
                type="button"
                className={`widget-settings__timer-mode glass-inset ${comboTimerMode === 'fixed' ? 'widget-settings__timer-mode--active' : ''}`}
                onClick={() => setComboTimerMode('fixed')}
              >
                <span className="widget-settings__timer-mode-title">Фиксированный</span>
                <span className="widget-settings__timer-mode-hint">Один раз задаёте длительность — при нажатии на счётчик сразу запускается таймер</span>
              </button>
              <button
                type="button"
                className={`widget-settings__timer-mode glass-inset ${comboTimerMode === 'flexible' ? 'widget-settings__timer-mode--active' : ''}`}
                onClick={() => setComboTimerMode('flexible')}
              >
                <span className="widget-settings__timer-mode-title">Гибкий</span>
                <span className="widget-settings__timer-mode-hint">При нажатии на счётчик открывается окно, где можно выбрать время каждый раз заново</span>
              </button>
            </div>
          )}

          {isFullWidgetSettings && isTimerMode && (
            <div className="widget-settings__target-block">
              <p className="widget-settings__label">Длительность таймера</p>
              <TimerWheelPicker
                hours={timerHours}
                minutes={timerMinutes}
                seconds={timerSeconds}
                onChange={({ hours, minutes, seconds }) => {
                  setTimerHours(hours);
                  setTimerMinutes(minutes);
                  setTimerSeconds(seconds);
                }}
              />
            </div>
          )}

          {showTimerConfigurator && !isFullWidgetSettings && (
            <div className={`widget-settings__timer-pane ${sessionActive ? 'widget-settings__timer-pane--active' : ''}`}>
              <div className={`widget-settings__timer-picker ${sessionActive ? 'widget-settings__timer-picker--hidden' : ''}`}>
                <TimerWheelPicker
                  hours={timerHours}
                  minutes={timerMinutes}
                  seconds={timerSeconds}
                  onChange={({ hours, minutes, seconds }) => {
                    setTimerHours(hours);
                    setTimerMinutes(minutes);
                    setTimerSeconds(seconds);
                  }}
                />
              </div>
              {sessionActive && isRunnableTimerPane && (
                <div className="widget-settings__timer-ring">
                  <TimerCircularProgress
                    remainingSeconds={sessionRemaining}
                    totalSeconds={sessionTotalSeconds}
                    size={210}
                  />
                </div>
              )}
            </div>
          )}

          {targetInvalid && <p className="widget-settings__error">Укажите положительное значение.</p>}

          <div className={`widget-settings__actions ${isTimerPane ? 'widget-settings__actions--timer' : ''}`}>
            {isRunnableTimerPane && (
              <>
                <button
                  type="button"
                  className={`widget-settings__save glass-cta widget-settings__save--progress ${sessionActive ? 'widget-settings__save--split-out' : ''}`}
                  onClick={() => void handlePrimary()}
                  disabled={saving || targetInvalid || sessionActive}
                >
                  {saving ? 'Запуск…' : 'Начать'}
                </button>
                <div className={`widget-settings__split-actions ${sessionActive ? 'widget-settings__split-actions--visible' : ''}`}>
                  <button
                    type="button"
                    className="widget-settings__split-btn widget-settings__split-btn--delete glass-pill"
                    onClick={() => void handleDeleteSession()}
                    disabled={saving}
                  >
                    Удалить
                  </button>
                  <button
                    type="button"
                    className="widget-settings__split-btn widget-settings__split-btn--pause glass-cta widget-settings__save--progress"
                    onClick={() => void handlePauseToggle()}
                    disabled={saving}
                  >
                    {sessionPaused ? 'Продолжить' : 'Пауза'}
                  </button>
                </div>
              </>
            )}

            {!isRunnableTimerPane && (
              <button
                type="button"
                className={`widget-settings__save glass-cta ${isTimerPane ? 'widget-settings__save--progress' : 'accent-gradient'}`}
                onClick={() => void handlePrimary()}
                disabled={saving || targetInvalid}
              >
                {primaryLabel}
              </button>
            )}

            {isComboMode && wizardStep !== 'combo_counter' && !sessionActive && (
              <button
                type="button"
                className="widget-settings__cancel glass-pill"
                onClick={() => setWizardStep(wizardStep === 'combo_timer_fixed' ? 'combo_timer_mode' : 'combo_counter')}
              >
                Назад
              </button>
            )}
            {!sessionActive && (
              <button type="button" className="widget-settings__cancel glass-pill" onClick={onClose}>
                Отмена
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
