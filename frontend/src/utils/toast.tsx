import type { ReactNode } from 'react';
import toast, { Toast } from 'react-hot-toast';
import { CheckIcon, WarningIcon } from '@/components/Icons';

const PROGRESS_SAVED_MESSAGE =
  'Сегодняшний прогресс уже сохранён. Отличная работа – возвращайтесь завтра!';

const SCORE_UPDATED_MESSAGE = 'Оценка за сегодня обновлена. Так держать!';

function ToastNotice({
  visible,
  icon,
  children,
}: {
  visible: boolean;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`toast-notice ${visible ? 'toast-notice--visible' : ''}`}>
      <span className="toast-notice__icon-wrap" aria-hidden>
        {icon}
      </span>
      <span className="toast-notice__text">{children}</span>
    </div>
  );
}

export function showDuplicateHabitToast() {
  toast.custom(
    (t: Toast) => (
      <ToastNotice visible={t.visible} icon={<WarningIcon size={17} className="toast-notice__icon" />}>
        Такая привычка уже есть
      </ToastNotice>
    ),
    { duration: 3200, position: 'top-center' },
  );
}

export function showProgressSavedToast() {
  toast.custom(
    (t: Toast) => (
      <ToastNotice visible={t.visible} icon={<WarningIcon size={17} className="toast-notice__icon" />}>
        {PROGRESS_SAVED_MESSAGE}
      </ToastNotice>
    ),
    { duration: 3800, position: 'top-center' },
  );
}

export function showScoreUpdatedToast() {
  toast.custom(
    (t: Toast) => (
      <ToastNotice visible={t.visible} icon={<CheckIcon size={17} className="toast-notice__icon" />}>
        {SCORE_UPDATED_MESSAGE}
      </ToastNotice>
    ),
    { duration: 3200, position: 'top-center' },
  );
}

export function showErrorToast(message: string) {
  toast.error(message, {
    duration: 4000,
    position: 'top-center',
    style: {
      background: 'rgba(18, 20, 44, 0.92)',
      color: 'rgba(255, 255, 255, 0.92)',
      border: '1px solid rgba(255, 255, 255, 0.16)',
      borderRadius: '18px',
    },
  });
}
