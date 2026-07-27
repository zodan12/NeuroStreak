import { useEffect, useMemo, useState } from 'react';
import { CloseIcon } from './Icons';
import './ChecklistModal.css';

interface ChecklistHabit {
  id: string;
  title: string;
  completed_today: boolean;
  due_today: boolean;
}

interface ChecklistModalProps {
  open: boolean;
  loading: boolean;
  saving: boolean;
  habits: ChecklistHabit[];
  availableHabits: ChecklistHabit[];
  productivityScore: number;
  wellbeingScore: number;
  moodScore: number;
  onClose: () => void;
  onToggleHabit: (id: string) => void;
  onAddHabit: (id: string) => void;
  onProductivityChange: (score: number) => void;
  onWellbeingChange: (score: number) => void;
  onMoodChange: (score: number) => void;
  onSubmit: () => void;
}

function ScoreRow({
  label,
  hint,
  max,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  max: number;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <section className="checklist-modal__section">
      <h3 className="checklist-modal__section-title">{label}</h3>
      <p className="checklist-modal__section-hint">{hint}</p>
      <p className="checklist-modal__value" aria-live="polite">
        {value > 0 ? value : '—'}
      </p>
      <div className={`checklist-modal__scores ${max <= 5 ? 'checklist-modal__scores--compact' : ''}`}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            className={`checklist-modal__score glass-inset glass-inset--interactive ${
              value === n ? 'checklist-modal__score--active glass-segment--active accent-gradient' : ''
            }`}
            onClick={() => onChange(n)}
          >
            {n}
          </button>
        ))}
      </div>
    </section>
  );
}

export function ChecklistModal({
  open,
  loading,
  saving,
  habits,
  availableHabits,
  productivityScore,
  wellbeingScore,
  moodScore,
  onClose,
  onToggleHabit,
  onAddHabit,
  onProductivityChange,
  onWellbeingChange,
  onMoodChange,
  onSubmit,
}: ChecklistModalProps) {
  const [step, setStep] = useState(0);
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setStep(0);
      setAddOpen(false);
    }
  }, [open]);

  const sortedAvailable = useMemo(
    () => [...availableHabits].sort((a, b) => a.title.localeCompare(b.title, 'ru')),
    [availableHabits],
  );

  if (!open) return null;

  const steps = ['Привычки', 'Продуктивность', 'Самочувствие', 'Настроение'];
  const isLast = step === steps.length - 1;
  const canNext =
    step === 0 ||
    (step === 1 && productivityScore >= 1) ||
    (step === 2 && wellbeingScore >= 1) ||
    (step === 3 && moodScore >= 1);

  const handleNext = () => {
    if (isLast) {
      onSubmit();
      return;
    }
    setStep((s) => Math.min(s + 1, steps.length - 1));
  };

  return (
    <div className="checklist-modal" role="dialog" aria-modal="true" aria-labelledby="checklist-title">
      <button type="button" className="checklist-modal__backdrop glass-backdrop" onClick={onClose} aria-label="Закрыть" />
      <div className="checklist-modal__sheet glass-modal-sheet glass-sheet-in">
        <span className="glass-edge" aria-hidden />
        <div className="glass-sheet-content checklist-modal__content">
          <div className="checklist-modal__header">
            <div>
              <h2 id="checklist-title" className="glass-title">Чек-лист дня</h2>
              <p className="checklist-modal__step-label">
                Шаг {step + 1} из {steps.length}: {steps[step]}
              </p>
            </div>
            <button type="button" className="checklist-modal__close glass-pill" onClick={onClose} aria-label="Закрыть">
              <CloseIcon />
            </button>
          </div>

          <div className="checklist-modal__progress" aria-hidden>
            {steps.map((_, i) => (
              <span key={i} className={`checklist-modal__dot ${i <= step ? 'checklist-modal__dot--active' : ''}`} />
            ))}
          </div>

          {loading ? (
            <p className="checklist-modal__loading">Загрузка…</p>
          ) : (
            <div className="checklist-modal__body">
              {step === 0 && (
                <section className="checklist-modal__section">
                  <h3 className="checklist-modal__section-title">Что выполнил сегодня?</h3>
                  <p className="checklist-modal__section-hint">
                    Отметь привычки из списка. Можно добавить любую, даже если сегодня не её день по расписанию.
                  </p>

                  {habits.length === 0 ? (
                    <p className="checklist-modal__empty">
                      Пока нет привычек в чек-листе — добавь их кнопкой ниже
                    </p>
                  ) : (
                    <ul className="checklist-modal__habits">
                      {habits.map((h) => (
                        <li key={h.id}>
                          <label className="checklist-modal__habit glass-inset glass-inset--interactive">
                            <input
                              type="checkbox"
                              checked={h.completed_today}
                              onChange={() => onToggleHabit(h.id)}
                            />
                            <span className="checklist-modal__habit-check" aria-hidden />
                            <span className="checklist-modal__habit-title">{h.title}</span>
                            {!h.due_today && (
                              <span className="checklist-modal__habit-badge">не по расписанию</span>
                            )}
                          </label>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="checklist-modal__add">
                    <button
                      type="button"
                      className="checklist-modal__add-toggle glass-inset glass-inset--interactive"
                      onClick={() => setAddOpen((v) => !v)}
                      aria-expanded={addOpen}
                    >
                      {addOpen ? 'Скрыть список' : '+ Добавить привычку'}
                    </button>
                    {addOpen && (
                      <ul className="checklist-modal__add-list">
                        {sortedAvailable.length === 0 ? (
                          <li className="checklist-modal__add-empty">Все активные привычки уже в чек-листе</li>
                        ) : (
                          sortedAvailable.map((h) => (
                            <li key={h.id}>
                              <button
                                type="button"
                                className="checklist-modal__add-item glass-inset glass-inset--interactive"
                                onClick={() => {
                                  onAddHabit(h.id);
                                  setAddOpen(false);
                                }}
                              >
                                <span>{h.title}</span>
                                {!h.due_today && (
                                  <span className="checklist-modal__habit-badge">не по расписанию</span>
                                )}
                              </button>
                            </li>
                          ))
                        )}
                      </ul>
                    )}
                  </div>
                </section>
              )}

              {step === 1 && (
                <ScoreRow
                  label="Продуктивность"
                  hint="Оценка от 1 до 10 — попадёт на график в статистике"
                  max={10}
                  value={productivityScore}
                  onChange={onProductivityChange}
                />
              )}

              {step === 2 && (
                <ScoreRow
                  label="Самочувствие"
                  hint="Как ты себя чувствуешь сегодня?"
                  max={5}
                  value={wellbeingScore}
                  onChange={onWellbeingChange}
                />
              )}

              {step === 3 && (
                <ScoreRow
                  label="Настроение"
                  hint="Какое у тебя настроение?"
                  max={5}
                  value={moodScore}
                  onChange={onMoodChange}
                />
              )}
            </div>
          )}

          <div className="checklist-modal__actions">
            {step > 0 && (
              <button
                type="button"
                className="checklist-modal__back glass-inset glass-inset--interactive"
                disabled={saving}
                onClick={() => setStep((s) => s - 1)}
              >
                Назад
              </button>
            )}
            <button
              type="button"
              className="checklist-modal__next glass-cta accent-gradient"
              disabled={loading || saving || !canNext}
              onClick={handleNext}
            >
              {saving ? 'Сохранение…' : isLast ? 'Сохранить' : 'Далее'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
