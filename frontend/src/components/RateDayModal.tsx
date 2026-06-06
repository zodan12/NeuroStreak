import { useEffect, useState } from 'react';
import { CloseIcon } from './Icons';
import './RateDayModal.css';

interface RateDayModalProps {
  open: boolean;
  initialScore?: number;
  alreadyRated: boolean;
  editMode?: boolean;
  saving: boolean;
  onClose: () => void;
  onSave: (score: number, edit?: boolean) => Promise<void>;
}

export function RateDayModal({
  open,
  initialScore,
  alreadyRated,
  editMode = false,
  saving,
  onClose,
  onSave,
}: RateDayModalProps) {
  const [selected, setSelected] = useState(initialScore ?? 0);

  useEffect(() => {
    if (open) setSelected(initialScore ?? 0);
  }, [open, initialScore]);

  if (!open) return null;

  const locked = alreadyRated && !editMode;

  const handleSave = async () => {
    if (selected < 1 || selected > 10 || saving || locked) return;
    await onSave(selected, editMode);
  };

  return (
    <div className="rate-modal" role="dialog" aria-modal="true" aria-labelledby="rate-title">
      <button type="button" className="rate-modal__backdrop glass-backdrop" onClick={onClose} aria-label="Закрыть" />
      <div className="rate-modal__sheet glass-modal-sheet glass-sheet-in">
        <span className="glass-edge" aria-hidden />
        <div className="glass-sheet-content">
        <div className="rate-modal__header">
          <h3 id="rate-title" className="glass-title">
            {editMode ? 'Изменить оценку' : 'Оценка дня'}
          </h3>
          <button type="button" className="rate-modal__close glass-pill" onClick={onClose} aria-label="Закрыть">
            <CloseIcon />
          </button>
        </div>

        <p className="rate-modal__hint glass-subtitle">
          {editMode
            ? 'Выберите новую оценку за сегодня'
            : alreadyRated
              ? 'Сегодня вы уже поставили оценку. Завтра можно снова.'
              : 'Выберите оценку от 1 до 10'}
        </p>
        <p className="rate-modal__value" aria-live="polite">
          {selected > 0 ? selected : '—'}
        </p>

        <div className="rate-modal__grid">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              className={`rate-modal__btn glass-inset glass-inset--interactive ${selected === n ? 'rate-modal__btn--active glass-segment--active accent-gradient' : ''}`}
              onClick={() => setSelected(n)}
            >
              {n}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="rate-modal__save glass-cta accent-gradient"
          disabled={selected < 1 || saving || locked}
          onClick={() => void handleSave()}
        >
          {saving ? 'Сохранение…' : 'Сохранить'}
        </button>
        </div>
      </div>
    </div>
  );
}
