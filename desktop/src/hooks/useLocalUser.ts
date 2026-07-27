import { useMemo } from 'react';
import { useAppStore } from '@/store/appStore';

/** Local desktop profile (no Telegram). */
export function useLocalUser() {
  const user = useAppStore((s) => s.user);

  return useMemo(() => {
    const first = user?.first_name?.trim() || 'Пользователь';
    const last = user?.last_name?.trim() || '';
    const displayName = [first, last].filter(Boolean).join(' ');
    const initials = `${first[0] ?? 'П'}${last[0] ?? ''}`.toUpperCase();
    return {
      displayName,
      initials,
      photoUrl: user?.photo_url || '',
    };
  }, [user]);
}
