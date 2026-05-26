import toast, { Toast } from 'react-hot-toast';
import { WarningIcon } from '@/components/Icons';

export function showDuplicateHabitToast() {
  toast.custom(
    (t: Toast) => (
      <div className={`dup-toast ${t.visible ? 'dup-toast--visible' : ''}`}>
        <WarningIcon className="dup-toast__icon" />
        <span>Такая привычка уже есть</span>
      </div>
    ),
    { duration: 3200, position: 'top-center' },
  );
}

export function showErrorToast(message: string) {
  toast.error(message, {
    duration: 4000,
    position: 'top-center',
    style: {
      background: '#1a1a1a',
      color: '#fff',
      border: '1px solid #333',
    },
  });
}
