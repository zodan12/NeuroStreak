import { create } from 'zustand';

export type AppTheme = 'cosmos' | 'pastel';

const STORAGE_KEY = 'lumora-theme';

function applyTheme(theme: AppTheme) {
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'pastel' ? '#f5efff' : '#000000');
  }
}

interface ThemeState {
  theme: AppTheme;
  initTheme: () => void;
  setTheme: (theme: AppTheme) => void;
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: 'cosmos',

  initTheme: () => {
    const stored = localStorage.getItem(STORAGE_KEY);
    const theme: AppTheme = stored === 'pastel' ? 'pastel' : 'cosmos';
    applyTheme(theme);
    set({ theme });
  },

  setTheme: (theme) => {
    localStorage.setItem(STORAGE_KEY, theme);
    applyTheme(theme);
    set({ theme });
  },

  toggleTheme: () => {
    const next: AppTheme = get().theme === 'cosmos' ? 'pastel' : 'cosmos';
    get().setTheme(next);
  },
}));
