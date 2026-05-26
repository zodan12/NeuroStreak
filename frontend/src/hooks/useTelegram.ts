import { useEffect, useMemo } from 'react';
import WebApp from '@twa-dev/sdk';

export function useTelegram() {
  const webApp = useMemo(() => {
    if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
      return window.Telegram.WebApp;
    }
    return WebApp;
  }, []);

  const user = webApp.initDataUnsafe?.user;

  useEffect(() => {
    webApp.ready();
    webApp.expand();
    webApp.setHeaderColor('#000000');
    webApp.setBackgroundColor('#000000');
    if (webApp.disableVerticalSwipes) {
      webApp.disableVerticalSwipes();
    }
  }, [webApp]);

  const displayName = useMemo(() => {
    if (!user) return 'Гость';
    const parts = [user.first_name, user.last_name].filter(Boolean);
    if (parts.length) return parts.join(' ');
    return user.username ?? 'Пользователь';
  }, [user]);

  const initials = useMemo(() => {
    const name = displayName.trim();
    if (!name) return '?';
    const words = name.split(/\s+/);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }, [displayName]);

  return {
    webApp,
    user,
    displayName,
    initials,
    photoUrl: user?.photo_url ?? '',
  };
}
