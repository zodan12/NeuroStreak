import { useEffect, useMemo, useState } from 'react';
import type { Habit, HabitWidgetConfig, HabitWidgetKind } from '@/types';
import { CloseIcon } from './Icons';
import './HabitWidgetSettingsModal.css';

interface HabitWidgetSettingsModalProps {
  open: boolean;
  habit: Habit | null;
  saving: boolean;
  onClose: () => void;
  onSave: (config: HabitWidgetConfig) => Promise<void>;
}

const TIMER_PRESETS = [
  { seconds: 900, label: '15 мин' },
  { seconds: 1800, label: '30 мин' },
  { seconds: 2700, label: '45 мин' },
] as const;

const COUNTER_PRESETS = [
  { value: 5, label: '5' },
  { value: 8, label: '8' },
  { value: 10, label: '10' },
] as const;

export function HabitWidgetSettingsModal({ open, habit, saving, onClose, onSave }: HabitWidgetSettingsModalProps) {
  const [kind, setKind] = useState<HabitWidgetKind>('none');
  const [targetInput, setTargetInput] = useState('');

  useEffect(() => {
    if (!open || !habit) return;
    const cfg = habit.widget_config;
    setKind(cfg.kind);
    setTargetInput(cfg.kind === 'none' || !cfg.target ? '' : String(cfg.kind === 'timer' ? Math.round(cfg.target / 60) : cfg.target));
  }, [open, habit]);

  const targetValue = useMemo(() => {
    const n = Number.parseInt(targetInput, 10);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return kind === 'timer' ? n * 60 : n;
  }, [kind, targetInput]);

  if (!open || !habit) return null;

  const save = async () => {
    const config: HabitWidgetConfig = kind === 'none' ? { kind: 'none' } : { kind, target: targetValue };
    await onSave(config);
  };

  const targetInvalid = kind !== 'none' && targetValue <= 0;

  return (
    <div className="widget-settings" role="dialog" aria-modal="true" aria-labelledby="widget-settings-title">
      <button type="button" className="widget-settings__backdrop glass-backdrop" onClick={onClose} aria-label="Закрыть" />
      <div className="widget-settings__sheet glass-modal-sheet glass-sheet-in">
        <span className="glass-edge" aria-hidden />
        <div className="glass-sheet-content">
          <div className="widget-settings__header">
            <div>
              <h2 id="widget-settings-title" className="glass-title">Виджет привычки</h2>
              <p className="widget-settings__subtitle">{habit.title}</p>
            </div>
            <button type="button" className="widget-settings__close glass-pill" onClick={onClose} aria-label="Закрыть">
              <CloseIcon />
            </button>
          </div>

          <div className="widget-settings__kinds">
            {[
              { id: 'none', label: 'Без виджета', hint: 'Обычная привычка' },
              { id: 'counter', label: 'Счетчик', hint: 'Клики до цели' },
              { id: 'timer', label: 'Таймер', hint: 'Обратный отсчет по времени' },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                className={`widget-settings__kind glass-inset glass-inset--interactive ${kind === option.id ? 'widget-settings__kind--active' : ''}`}
                onClick={() => setKind(option.id as HabitWidgetKind)}
              >
                <span className="widget-settings__kind-title">{option.label}</span>
                <span className="widget-settings__kind-hint">{option.hint}</span>
              </button>
            ))}
          </div>

          {kind === 'counter' && (
            <div className="widget-settings__target-block">
              <p className="widget-settings__label">Цель на день</p>
              <div className="widget-settings__preset-row">
                {COUNTER_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    className={`glass-segment ${targetValue === preset.value ? 'glass-segment--active accent-gradient' : ''}`}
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

          {kind === 'timer' && (
            <div className="widget-settings__target-block">
              <p className="widget-settings__label">Минут в день</p>
              <div className="widget-settings__preset-row">
                {TIMER_PRESETS.map((preset) => (
                  <button
                    key={preset.seconds}
                    type="button"
                    className={`glass-segment ${targetValue === preset.seconds ? 'glass-segment--active accent-gradient' : ''}`}
                    onClick={() => setTargetInput(String(preset.seconds / 60))}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <input
                className="widget-settings__input glass-inset glass-inset--field"
                inputMode="numeric"
                placeholder="Например: 30"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          )}

          {targetInvalid && <p className="widget-settings__error">Укажите положительную цель на день.</p>}

          <button
            type="button"
            className="widget-settings__save glass-cta accent-gradient"
            onClick={() => void save()}
            disabled={saving || targetInvalid}
          >
            {saving ? 'Сохранение…' : 'Сохранить'}
          </button>
        </div>
      </div>
    </div>
  );
}
