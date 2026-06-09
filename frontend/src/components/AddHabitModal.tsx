import { FormEvent, useEffect, useState } from 'react';
import { ApiError } from '@/api/client';
import { showDuplicateHabitToast, showErrorToast } from '@/utils/toast';
import { ChevronLeftIcon, CloseIcon } from './Icons';
import './AddHabitModal.css';

const DURATION_PRESETS = [
  { days: 21, label: '21 день' },
  { days: 30, label: '30 дней' },
  { days: 66, label: '66 дней' },
] as const;

const MIN_DAYS = 1;
const MAX_DAYS = 365;

interface AddHabitModalProps {
  open: boolean;
  presets: string[];
  existingTitles: string[];
  onClose: () => void;
  onAdd: (title: string, totalDays: number) => Promise<void>;
}

type Step = 'pick' | 'duration';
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

  const goToDuration = (title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;

    if (exists(trimmed)) {
      showDuplicateHabitToast();
      return;
    }

    setPendingTitle(trimmed);
    setSelectedDays(66);
    setDurationMode('preset');
    setCustomDays('');
    setStepAnim('forward');
    setStep('duration');
  };

  const goBackToPick = () => {
    setStepAnim('back');
    setStep('pick');
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    goToDuration(custom);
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
    if (!days || !pendingTitle) return;

    setSaving(true);
    try {
      await onAdd(pendingTitle, days);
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
  const canCreate = resolvedDays() !== null && !saving;

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="add-habit-title">
      <button type="button" className="modal__backdrop glass-backdrop" onClick={onClose} aria-label="Закрыть" />
      <div className="modal__sheet glass-modal-sheet glass-sheet-in">
        <span className="glass-edge" aria-hidden />
        <div className="glass-sheet-content">
          <div className="modal__header">
            <div className="modal__header-main">
              {step === 'duration' && (
                <button
                  type="button"
                  className="modal__back glass-pill"
                  onClick={goBackToPick}
                  aria-label="Назад"
                >
                  <ChevronLeftIcon />
                </button>
              )}
              <div>
                <h2 id="add-habit-title" className="modal__title glass-title">
                  {step === 'pick' ? 'Новая привычка' : 'Длительность'}
                </h2>
                {step === 'duration' && (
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
                    {presets.map((title) => {
                      const taken = exists(title);
                      return (
                        <li key={title}>
                          <button
                            type="button"
                            className="modal__preset glass-inset glass-inset--interactive"
                            disabled={taken || saving}
                            onClick={() => goToDuration(title)}
                          >
                            <span>{title}</span>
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
