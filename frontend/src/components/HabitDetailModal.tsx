import { FormEvent, useEffect, useState } from 'react';
import { ApiError } from '@/api/client';
import type { Habit } from '@/types';
import { showDuplicateHabitToast, showErrorToast } from '@/utils/toast';
import { CloseIcon } from './Icons';
import './HabitDetailModal.css';

interface HabitDetailModalProps {
  habitId: string | null;
  onClose: () => void;
  onLoad: (id: string) => Promise<Habit>;
  onSave: (id: string, title: string, description: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function HabitDetailModal({ habitId, onClose, onLoad, onSave, onDelete }: HabitDetailModalProps) {
  const [habit, setHabit] = useState<Habit | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!habitId) {
      setHabit(null);
      return;
    }
    setLoading(true);
    void onLoad(habitId)
      .then((h) => {
        setHabit(h);
        setTitle(h.title);
        setDescription(h.description ?? '');
      })
      .catch((err) => {
        showErrorToast(err instanceof ApiError ? err.message : 'Не удалось загрузить привычку');
        onClose();
      })
      .finally(() => setLoading(false));
  }, [habitId, onLoad, onClose]);

  if (!habitId) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!habit || saving) return;
    const t = title.trim();
    if (!t) return;
    setSaving(true);
    try {
      await onSave(habit.id, t, description.trim());
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.isHabitDuplicate) {
        showDuplicateHabitToast();
      } else {
        showErrorToast(err instanceof ApiError ? err.message : 'Не удалось сохранить');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!habit || deleting) return;
    if (!window.confirm('Удалить эту привычку?')) return;
    setDeleting(true);
    try {
      await onDelete(habit.id);
      onClose();
    } catch (err) {
      showErrorToast(err instanceof ApiError ? err.message : 'Не удалось удалить');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="habit-detail" role="dialog" aria-modal="true" aria-labelledby="habit-detail-title">
      <button type="button" className="habit-detail__backdrop glass-backdrop" onClick={onClose} aria-label="Закрыть" />
      <div className="habit-detail__sheet glass-modal-sheet glass-sheet-in">
        <span className="glass-edge" aria-hidden />
        <div className="glass-sheet-content">
        <div className="habit-detail__header">
          <h2 id="habit-detail-title" className="glass-title">Привычка</h2>
          <button type="button" className="habit-detail__close glass-pill" onClick={onClose} aria-label="Закрыть">
            <CloseIcon />
          </button>
        </div>

        {loading || !habit ? (
          <p className="habit-detail__loading">Загрузка…</p>
        ) : (
          <form className="habit-detail__form" onSubmit={(e) => void handleSubmit(e)}>
            <label className="habit-detail__label">
              Название
              <input
                className="habit-detail__input glass-inset glass-inset--field"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                required
              />
            </label>

            <label className="habit-detail__label">
              Описание
              <textarea
                className="habit-detail__textarea glass-inset glass-inset--field"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Зачем эта привычка, как выполнять…"
                rows={5}
                maxLength={2000}
              />
            </label>

            <div className="habit-detail__progress">
              <span>
                Прогресс: {habit.percent}% ({habit.days_passed}/{habit.total_days})
              </span>
              <span>Жизни: {habit.lives}/2</span>
            </div>

            <button type="submit" className="habit-detail__save glass-cta accent-gradient" disabled={saving || !title.trim()}>
              {saving ? 'Сохранение…' : 'Сохранить'}
            </button>

            <button
              type="button"
              className="habit-detail__delete"
              onClick={() => void handleDelete()}
              disabled={deleting}
            >
              {deleting ? 'Удаление…' : 'Удалить привычку'}
            </button>
          </form>
        )}
        </div>
      </div>
    </div>
  );
}
