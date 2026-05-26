import { useEffect, useState } from 'react';
import { ApiError } from '@/api/client';
import { showErrorToast } from '@/utils/toast';
import { CloseIcon } from './Icons';
import './RateDayModal.css';

interface RateDayModalProps {
  open: boolean;
  initialScore?: number;
  alreadyRated: boolean;
  saving: boolean;
  onClose: () => void;
  onSave: (score: number) => Promise<void>;
}

export function RateDayModal({ open, initialScore, alreadyRated, saving, onClose, onSave }: RateDayModalProps) {
  const [selected, setSelected] = useState(initialScore ?? 0);

  useEffect(() => {
    if (open) setSelected(initialScore ?? 0);
  }, [open, initialScore]);

  if (!open) return null;

  const handleSave = async () => {
    if (selected < 1 || selected > 10 || saving || alreadyRated) return;
    try {
      await onSave(selected);
    } catch (err) {
      if (err instanceof ApiError) {
        showErrorToast(err.message);
      } else {
        showErrorToast('Не удалось сохранить оценку');
      }
    }
  };

  return (
    <div className="rate-modal" role="dialog" aria-modal="true" aria-labelledby="rate-title">
      <button type="button" className="rate-modal__backdrop" onClick={onClose} aria-label="Закрыть" />
      <div className="rate-modal__sheet">
        <div className="rate-modal__header">
          <h3 id="rate-title">Оценка дня</h3>
          <button type="button" className="rate-modal__close" onClick={onClose} aria-label="Закрыть">
            <CloseIcon />
          </button>
        </div>

        <p className="rate-modal__hint">
          {alreadyRated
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
              className={`rate-modal__btn ${selected === n ? 'rate-modal__btn--active accent-gradient' : ''}`}
              onClick={() => setSelected(n)}
            >
              {n}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="rate-modal__save accent-gradient"
          disabled={selected < 1 || saving || alreadyRated}
          onClick={() => void handleSave()}
        >
          {saving ? 'Сохранение…' : 'Сохранить'}
        </button>
      </div>
    </div>
  );
}
