import { FormEvent, useState } from 'react';
import { ApiError } from '@/api/client';
import { showDuplicateHabitToast, showErrorToast } from '@/utils/toast';
import { CloseIcon } from './Icons';
import './AddHabitModal.css';

interface AddHabitModalProps {
  open: boolean;
  presets: string[];
  existingTitles: string[];
  onClose: () => void;
  onAdd: (title: string) => Promise<void>;
}

export function AddHabitModal({ open, presets, existingTitles, onClose, onAdd }: AddHabitModalProps) {
  const [custom, setCustom] = useState('');
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'presets' | 'custom'>('presets');

  if (!open) return null;

  const norm = (s: string) => s.trim().toLowerCase();
  const exists = (title: string) => existingTitles.some((t) => norm(t) === norm(title));

  const handleSelect = async (title: string) => {
    if (saving) return;
    const trimmed = title.trim();
    if (!trimmed) return;

    if (exists(trimmed)) {
      showDuplicateHabitToast();
      return;
    }

    setSaving(true);
    try {
      await onAdd(trimmed);
      setCustom('');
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

  const handleCustomSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await handleSelect(custom);
  };

  const customTaken = custom.trim() !== '' && exists(custom);

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="add-habit-title">
      <button type="button" className="modal__backdrop glass-backdrop" onClick={onClose} aria-label="Закрыть" />
      <div className="modal__sheet glass-modal-sheet glass-sheet-in">
        <span className="glass-edge" aria-hidden />
        <div className="glass-sheet-content">
        <div className="modal__header">
          <h2 id="add-habit-title" className="modal__title glass-title">
            Новая привычка
          </h2>
          <button type="button" className="modal__close glass-pill" onClick={onClose} aria-label="Закрыть">
            <CloseIcon />
          </button>
        </div>

        <div className="modal__tabs">
          <button
            type="button"
            className={`modal__tab glass-segment ${tab === 'presets' ? 'glass-segment--active accent-gradient' : ''}`}
            onClick={() => setTab('presets')}
          >
            Популярные
          </button>
          <button
            type="button"
            className={`modal__tab glass-segment ${tab === 'custom' ? 'glass-segment--active accent-gradient' : ''}`}
            onClick={() => setTab('custom')}
          >
            Своя
          </button>
        </div>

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
                    onClick={() => void handleSelect(title)}
                  >
                    <span>{title}</span>
                    {taken && <span className="modal__preset-badge">Добавлено</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <form className="modal__form" onSubmit={(e) => void handleCustomSubmit(e)}>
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
              {saving ? 'Сохранение…' : 'Добавить'}
            </button>
          </form>
        )}
        </div>
      </div>
    </div>
  );
}
