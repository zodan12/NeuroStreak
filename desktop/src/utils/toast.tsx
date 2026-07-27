import type { ReactNode } from 'react';
import toast, { Toast } from 'react-hot-toast';
import { CheckIcon, WarningIcon } from '@/components/Icons';

const PROGRESS_SAVED_MESSAGE =
  'Сегодняшний прогресс уже сохранён. Отличная работа – возвращайтесь завтра!';

const SCORE_UPDATED_MESSAGE = 'Оценка за сегодня обновлена. Так держать!';

const HABIT_DELETED_MESSAGE = 'Привычка успешно удалена';

type ToastVariant = 'warn' | 'success' | 'error';

function ToastNotice({
  visible,
  icon,
  children,
  variant = 'warn',
}: {
  visible: boolean;
  icon: ReactNode;
  children: ReactNode;
  variant?: ToastVariant;
}) {
  return (
    <div className={`toast-notice ${visible ? 'toast-notice--visible' : ''}`}>
      <span
        className={`toast-notice__icon-wrap toast-notice__icon-wrap--${variant}`}
        aria-hidden
      >
        {icon}
      </span>
      <span className="toast-notice__text">{children}</span>
    </div>
  );
}

export function showDuplicateHabitToast() {
  toast.custom(
    (t: Toast) => (
      <ToastNotice
        visible={t.visible}
        variant="warn"
        icon={<WarningIcon size={17} className="toast-notice__icon" />}
      >
        Такая привычка уже есть
      </ToastNotice>
    ),
    { duration: 3200, position: 'top-center' },
  );
}

export function showProgressSavedToast() {
  toast.custom(
    (t: Toast) => (
      <ToastNotice
        visible={t.visible}
        variant="warn"
        icon={<WarningIcon size={17} className="toast-notice__icon" />}
      >
        {PROGRESS_SAVED_MESSAGE}
      </ToastNotice>
    ),
    { duration: 3800, position: 'top-center' },
  );
}

export function showScoreUpdatedToast() {
  toast.custom(
    (t: Toast) => (
      <ToastNotice
        visible={t.visible}
        variant="success"
        icon={<CheckIcon size={17} className="toast-notice__icon" />}
      >
        {SCORE_UPDATED_MESSAGE}
      </ToastNotice>
    ),
    { duration: 3200, position: 'top-center' },
  );
}

export function showHabitDeletedToast() {
  toast.custom(
    (t: Toast) => (
      <ToastNotice
        visible={t.visible}
        variant="success"
        icon={<CheckIcon size={17} className="toast-notice__icon" />}
      >
        {HABIT_DELETED_MESSAGE}
      </ToastNotice>
    ),
    { duration: 3200, position: 'top-center' },
  );
}

export function showChecklistSavedToast() {
  toast.custom(
    (t: Toast) => (
      <ToastNotice
        visible={t.visible}
        variant="success"
        icon={<CheckIcon size={17} className="toast-notice__icon" />}
      >
        Чек-лист сохранён. Отличный день!
      </ToastNotice>
    ),
    { duration: 3200, position: 'top-center' },
  );
}

export function showLifeBurnToast(message: string) {
  toast.custom(
    (t: Toast) => (
      <ToastNotice
        visible={t.visible}
        variant="error"
        icon={<WarningIcon size={17} className="toast-notice__icon" />}
      >
        {message}
      </ToastNotice>
    ),
    { duration: 6000, position: 'top-center' },
  );
}

export function showLifeRestoreToast(days: number, hours: number, minutes: number) {
  toast.custom(
    (t: Toast) => (
      <ToastNotice
        visible={t.visible}
        variant="warn"
        icon={<WarningIcon size={17} className="toast-notice__icon" />}
      >
        Восстановление жизни через: {days} д. {hours} ч. {minutes} мин.
      </ToastNotice>
    ),
    { duration: 4500, position: 'top-center' },
  );
}

export function showErrorToast(message: string) {
  toast.custom(
    (t: Toast) => (
      <ToastNotice
        visible={t.visible}
        variant="error"
        icon={<WarningIcon size={17} className="toast-notice__icon" />}
      >
        {message}
      </ToastNotice>
    ),
    { duration: 4000, position: 'top-center' },
  );
}
