import { FormEvent, useEffect, useState } from 'react';
import { ApiError } from '@/services/api';
import type { HabitPreset, HabitRecurrence, HabitWidgetConfig } from '@/types';
import { showDuplicateHabitToast, showErrorToast } from '@/utils/toast';
import {
  DEFAULT_RECURRENCE,
  RECURRENCE_KIND_OPTIONS,
  WEEKDAY_LABELS,
  isRecurrenceValid,
  recurrenceForKind,
  recurrencePreview,
  toggleMonthDay,
  toggleWeekDay,
} from '@/utils/recurrence';
import { ChevronLeftIcon, CloseIcon } from './Icons';
import './AddHabitModal.css';

const DURATION_PRESETS = [
  { days: 21, label: '21 день' },
  { days: 30, label: '30 дней' },
  { days: 66, label: '66 дней' },
] as const;

const INTERVAL_PRESETS = [
  { days: 2, label: 'Через день' },
  { days: 3, label: 'Каждые 3 дня' },
  { days: 7, label: 'Раз в неделю' },
] as const;

const MIN_DAYS = 1;
const MAX_DAYS = 365;
const MIN_INTERVAL = 1;
const MAX_INTERVAL = 365;

interface AddHabitModalProps {
  open: boolean;
  presets: HabitPreset[];
  existingTitles: string[];
  onClose: () => void;
  onAdd: (title: string, totalDays: number, recurrence: HabitRecurrence, widgetConfig?: HabitWidgetConfig) => Promise<void>;
}

type Step = 'pick' | 'schedule' | 'duration';
type DurationMode = 'preset' | 'custom';
type AnimDir = 'forward' | 'back';

const TAB_ORDER = { presets: 0, custom: 1 } as const;

const tabPanelClass = (dir: AnimDir) =>
  `glass-tab-panel${dir === 'back' ? ' glass-tab-panel--back' : ''}`;

export function AddHabitModal({ open, presets, existingTitles, onClose, onAdd }: AddHabitModalProps) {
  const [custom, setCustom] = useState('');
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'presets' | 'custom'>('presets');
  const [tabAnim, setTabAnim] = useState<AnimDir>('forward');
  const [step, setStep] = useState<Step>('pick');
  const [stepAnim, setStepAnim] = useState<AnimDir>('forward');
  const [pendingTitle, setPendingTitle] = useState('');
  const [pendingPresetDays, setPendingPresetDays] = useState<number | null>(null);
  const [pendingWidgetConfig, setPendingWidgetConfig] = useState<HabitWidgetConfig | undefined>(undefined);
  const [recurrence, setRecurrence] = useState<HabitRecurrence>(DEFAULT_RECURRENCE);
  const [intervalCustom, setIntervalCustom] = useState('');
  const [intervalMode, setIntervalMode] = useState<'preset' | 'custom'>('preset');
  const [selectedDays, setSelectedDays] = useState(66);
  const [durationMode, setDurationMode] = useState<DurationMode>('preset');
  const [customDays, setCustomDays] = useState('');

  useEffect(() => {
    if (!open) {
      setCustom('');
      setTab('presets');
      setTabAnim('forward');
      setStep('pick');
      setStepAnim('forward');
      setPendingTitle('');
      setPendingPresetDays(null);
      setPendingWidgetConfig(undefined);
      setRecurrence(DEFAULT_RECURRENCE);
      setIntervalCustom('');
      setIntervalMode('preset');
      setSelectedDays(66);
      setDurationMode('preset');
      setCustomDays('');
      setSaving(false);
    }
  }, [open]);

  if (!open) return null;

  const norm = (s: string) => s.trim().toLowerCase();
  const exists = (title: string) => existingTitles.some((t) => norm(t) === norm(title));

  const selectTab = (next: 'presets' | 'custom') => {
    if (next === tab) return;
    setTabAnim(TAB_ORDER[next] > TAB_ORDER[tab] ? 'forward' : 'back');
    setTab(next);
  };

  const goToSchedule = (presetOrTitle: HabitPreset | string) => {
    const preset = typeof presetOrTitle === 'string' ? undefined : presetOrTitle;
    const trimmed = (typeof presetOrTitle === 'string' ? presetOrTitle : presetOrTitle.title).trim();
    if (!trimmed) return;

    if (exists(trimmed)) {
      showDuplicateHabitToast();
      return;
    }

    setPendingTitle(trimmed);
    setPendingPresetDays(preset?.total_days ?? null);
    setPendingWidgetConfig(preset?.widget_config);
    setRecurrence(preset?.recurrence ?? DEFAULT_RECURRENCE);
    setIntervalCustom('');
    setIntervalMode('preset');
    setStepAnim('forward');
    setStep('schedule');
  };

  const goToDuration = () => {
    setSelectedDays(pendingPresetDays ?? 66);
    setDurationMode('preset');
    setCustomDays(pendingPresetDays ? String(pendingPresetDays) : '');
    setStepAnim('forward');
    setStep('duration');
  };

  const goBackFromDuration = () => {
    setStepAnim('back');
    setStep('schedule');
  };

  const goBackFromSchedule = () => {
    setStepAnim('back');
    setStep('pick');
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    goToSchedule(custom);
  };

  const selectRecurrenceKind = (kind: HabitRecurrence['kind']) => {
    const next = recurrenceForKind(kind);
    setRecurrence(next);
    if (kind === 'interval') {
      setIntervalMode('preset');
      setIntervalCustom('');
    }
  };

  const resolvedIntervalDays = (): number | null => {
    if (recurrence.kind !== 'interval') return null;
    if (intervalMode === 'custom') {
      const n = Number.parseInt(intervalCustom, 10);
      if (!Number.isFinite(n) || n < MIN_INTERVAL || n > MAX_INTERVAL) return null;
      return n;
    }
    return recurrence.interval_days ?? 2;
  };

  const effectiveRecurrence = (): HabitRecurrence => {
    if (recurrence.kind !== 'interval') return recurrence;
    const days = resolvedIntervalDays();
    return {
      ...recurrence,
      interval_days: days ?? recurrence.interval_days ?? 2,
    };
  };

  const resolvedDays = (): number | null => {
    if (durationMode === 'custom') {
      const n = Number.parseInt(customDays, 10);
      if (!Number.isFinite(n) || n < MIN_DAYS || n > MAX_DAYS) return null;
      return n;
    }
    return selectedDays;
  };

  const handleCreate = async () => {
    if (saving) return;
    const days = resolvedDays();
    const rec = effectiveRecurrence();
    if (!days || !pendingTitle || !isRecurrenceValid(rec)) return;

    setSaving(true);
    try {
      await onAdd(pendingTitle, days, rec, pendingWidgetConfig ?? { kind: 'none' });
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.isHabitDuplicate) {
        showDuplicateHabitToast();
      } else if (err instanceof ApiError) {
        showErrorToast(err.message);
      } else {
        showErrorToast('Не удалось добавить привычку. Проверьте, что backend запущен.');
      }
    } finally {
      setSaving(false);
    }
  };

  const customTaken = custom.trim() !== '' && exists(custom);
  const customDaysInvalid =
    durationMode === 'custom' &&
    customDays.trim() !== '' &&
    resolvedDays() === null;
  const intervalCustomInvalid =
    recurrence.kind === 'interval' &&
    intervalMode === 'custom' &&
    intervalCustom.trim() !== '' &&
    resolvedIntervalDays() === null;
  const canProceedSchedule = isRecurrenceValid(effectiveRecurrence());
  const canCreate = resolvedDays() !== null && !saving;

  const stepTitle =
    step === 'pick' ? 'Новая привычка' : step === 'schedule' ? 'Периодичность' : 'Длительность';

  const handleBack =
    step === 'duration' ? goBackFromDuration : step === 'schedule' ? goBackFromSchedule : undefined;

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="add-habit-title">
      <button type="button" className="modal__backdrop glass-backdrop" onClick={onClose} aria-label="Закрыть" />
      <div className="modal__sheet glass-modal-sheet glass-sheet-in">
        <span className="glass-edge" aria-hidden />
        <div className="glass-sheet-content">
          <div className="modal__header">
            <div className="modal__header-main">
              {step !== 'pick' && (
                <button
                  type="button"
                  className="modal__back glass-pill"
                  onClick={handleBack}
                  aria-label="Назад"
                >
                  <ChevronLeftIcon />
                </button>
              )}
              <div>
                <h2 id="add-habit-title" className="modal__title glass-title">
                  {stepTitle}
                </h2>
                {step !== 'pick' && (
                  <p className="modal__subtitle">{pendingTitle}</p>
                )}
              </div>
            </div>
            <button type="button" className="modal__close glass-pill" onClick={onClose} aria-label="Закрыть">
              <CloseIcon />
            </button>
          </div>

          {step === 'pick' ? (
            <>
              <div className="modal__tabs">
                <button
                  type="button"
                  className={`modal__tab glass-segment ${tab === 'presets' ? 'glass-segment--active accent-gradient' : ''}`}
                  onClick={() => selectTab('presets')}
                >
                  Популярные
                </button>
                <button
                  type="button"
                  className={`modal__tab glass-segment ${tab === 'custom' ? 'glass-segment--active accent-gradient' : ''}`}
                  onClick={() => selectTab('custom')}
                >
                  Своя
                </button>
              </div>

              <div key={tab} className={`modal__tab-panel ${tabPanelClass(tabAnim)}`}>
                {tab === 'presets' ? (
                  <ul className="modal__list">
                    {presets.map((preset) => {
                      const taken = exists(preset.title);
                      return (
                        <li key={preset.id}>
                          <button
                            type="button"
                            className="modal__preset glass-inset glass-inset--interactive"
                            disabled={taken || saving}
                            onClick={() => goToSchedule(preset)}
                          >
                            <span>{preset.title}</span>
                            {taken && <span className="modal__preset-badge">Добавлено</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <form className="modal__form" onSubmit={handleCustomSubmit}>
                    <input
                      className="modal__input glass-inset glass-inset--field"
                      placeholder="Название привычки"
                      value={custom}
                      onChange={(e) => setCustom(e.target.value)}
                      maxLength={120}
                      autoFocus
                      disabled={saving}
                    />
                    {customTaken && (
                      <p className="modal__error">Такая привычка уже есть</p>
                    )}
                    <button
                      type="submit"
                      className="modal__submit glass-cta accent-gradient"
                      disabled={!custom.trim() || saving || customTaken}
                    >
                      Далее
                    </button>
                  </form>
                )}
              </div>
            </>
          ) : step === 'schedule' ? (
            <div key="schedule" className={`modal__schedule-panel ${tabPanelClass(stepAnim)}`}>
              <div className="modal__schedule">
                <p className="modal__schedule-intro">
                  Как часто вы хотите выполнять эту привычку?
                </p>

                <div className="modal__schedule-kinds">
                  {RECURRENCE_KIND_OPTIONS.map(({ kind, title, hint }) => (
                    <button
                      key={kind}
                      type="button"
                      className={`modal__schedule-kind glass-inset glass-inset--interactive ${
                        recurrence.kind === kind ? 'modal__schedule-kind--active' : ''
                      }`}
                      onClick={() => selectRecurrenceKind(kind)}
                    >
                      <span className="modal__schedule-kind-title">{title}</span>
                      <span className="modal__schedule-kind-hint">{hint}</span>
                    </button>
                  ))}
                </div>

                {recurrence.kind === 'weekly_fixed' && (
                  <div className="modal__schedule-detail">
                    <p className="modal__schedule-detail-label">Дни недели</p>
                    <div className="modal__chip-row">
                      {WEEKDAY_LABELS.map((label, i) => {
                        const day = i + 1;
                        const active = recurrence.week_days?.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            className={`modal__chip glass-segment ${active ? 'glass-segment--active accent-gradient' : ''}`}
                            onClick={() =>
                              setRecurrence((r) => ({
                                ...r,
                                week_days: toggleWeekDay(r.week_days ?? [], day),
                              }))
                            }
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {recurrence.kind === 'monthly_fixed' && (
                  <div className="modal__schedule-detail">
                    <p className="modal__schedule-detail-label">Числа месяца</p>
                    <div className="modal__month-grid">
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                        const active = recurrence.month_days?.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            className={`modal__month-chip glass-segment ${active ? 'glass-segment--active accent-gradient' : ''}`}
                            onClick={() =>
                              setRecurrence((r) => ({
                                ...r,
                                month_days: toggleMonthDay(r.month_days ?? [], day),
                              }))
                            }
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {recurrence.kind === 'interval' && (
                  <div className="modal__schedule-detail">
                    <p className="modal__schedule-detail-label">Интервал</p>
                    <div className="modal__chip-row modal__chip-row--wrap">
                      {INTERVAL_PRESETS.map(({ days, label }) => (
                        <button
                          key={days}
                          type="button"
                          className={`modal__chip glass-segment ${
                            intervalMode === 'preset' && recurrence.interval_days === days
                              ? 'glass-segment--active accent-gradient'
                              : ''
                          }`}
                          onClick={() => {
                            setIntervalMode('preset');
                            setIntervalCustom('');
                            setRecurrence((r) => ({ ...r, interval_days: days }));
                          }}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className={`modal__duration-custom-toggle glass-inset glass-inset--interactive ${
                        intervalMode === 'custom' ? 'modal__duration-custom-toggle--active' : ''
                      }`}
                      onClick={() => setIntervalMode('custom')}
                    >
                      Своё значение
                    </button>
                    {intervalMode === 'custom' && (
                      <div className="modal__duration-custom-field">
                        <input
                          type="number"
                          inputMode="numeric"
                          min={MIN_INTERVAL}
                          max={MAX_INTERVAL}
                          className="modal__input glass-inset glass-inset--field"
                          placeholder={`От ${MIN_INTERVAL} до ${MAX_INTERVAL} дней`}
                          value={intervalCustom}
                          onChange={(e) => setIntervalCustom(e.target.value.replace(/\D/g, ''))}
                          autoFocus
                        />
                        {intervalCustomInvalid && (
                          <p className="modal__error">
                            Укажите число от {MIN_INTERVAL} до {MAX_INTERVAL}
                          </p>
                        )}
                      </div>
                    )}
                    <label className="modal__schedule-check glass-inset">
                      <input
                        type="checkbox"
                        checked={recurrence.interval_shift ?? true}
                        onChange={(e) =>
                          setRecurrence((r) => ({ ...r, interval_shift: e.target.checked }))
                        }
                      />
                      <span>Сдвигать интервал после выполнения</span>
                    </label>
                  </div>
                )}

                {recurrence.kind === 'weekly_quota' && (
                  <div className="modal__schedule-detail">
                    <p className="modal__schedule-detail-label">Сколько раз в неделю</p>
                    <div className="modal__chip-row">
                      {Array.from({ length: 7 }, (_, i) => i + 1).map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={`modal__chip modal__chip--quota glass-segment ${
                            recurrence.weekly_target === n ? 'glass-segment--active accent-gradient' : ''
                          }`}
                          onClick={() =>
                            setRecurrence((r) => ({ ...r, weekly_target: n }))
                          }
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                    <p className="modal__schedule-detail-note">
                      7 дней отсчитываются с даты создания — выполняйте норму в любые дни этого окна.
                    </p>
                  </div>
                )}

                <p className="modal__schedule-preview">
                  {recurrencePreview(effectiveRecurrence())}
                </p>

                <button
                  type="button"
                  className="modal__submit glass-cta accent-gradient"
                  disabled={!canProceedSchedule || saving}
                  onClick={goToDuration}
                >
                  Далее
                </button>
              </div>
            </div>
          ) : (
            <div key="duration" className={`modal__duration-panel ${tabPanelClass(stepAnim)}`}>
            <div className="modal__duration">
              <div className="modal__duration-intro">
                <h3 className="modal__duration-heading">Длительность привычки</h3>
                <ul className="modal__duration-list">
                  <li>— 21 день (рекомендуется для новичков)</li>
                  <li>— 30 дней (стандартный челлендж)</li>
                  <li>— 66 дней (оптимально для устойчивого результата)</li>
                </ul>
                <p className="modal__duration-note">
                  «В среднем привычка формируется за 66 дней, но вы можете выбрать любой срок. Главное — регулярность».
                </p>
              </div>

              <div className="modal__duration-options">
                {DURATION_PRESETS.map(({ days, label }) => (
                  <button
                    key={days}
                    type="button"
                    className={`modal__duration-option glass-segment ${
                      durationMode === 'preset' && selectedDays === days ? 'glass-segment--active accent-gradient' : ''
                    }`}
                    onClick={() => {
                      setDurationMode('preset');
                      setSelectedDays(days);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="modal__duration-custom">
                <button
                  type="button"
                  className={`modal__duration-custom-toggle glass-inset glass-inset--interactive ${
                    durationMode === 'custom' ? 'modal__duration-custom-toggle--active' : ''
                  }`}
                  onClick={() => setDurationMode('custom')}
                >
                  Своё значение
                </button>
                {durationMode === 'custom' && (
                  <div className="modal__duration-custom-field">
                    <input
                      type="number"
                      inputMode="numeric"
                      min={MIN_DAYS}
                      max={MAX_DAYS}
                      className="modal__input glass-inset glass-inset--field"
                      placeholder={`От ${MIN_DAYS} до ${MAX_DAYS} дней`}
                      value={customDays}
                      onChange={(e) => setCustomDays(e.target.value.replace(/\D/g, ''))}
                      autoFocus
                    />
                    {customDaysInvalid && (
                      <p className="modal__error">Укажите число от {MIN_DAYS} до {MAX_DAYS}</p>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="modal__submit glass-cta accent-gradient"
                disabled={!canCreate}
                onClick={() => void handleCreate()}
              >
                {saving ? 'Создание…' : 'Создать привычку'}
              </button>
            </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
