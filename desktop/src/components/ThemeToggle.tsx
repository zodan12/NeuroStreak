import { useThemeStore, type AppTheme } from '@/store/themeStore';
import './ThemeToggle.css';

const OPTIONS: { id: AppTheme; label: string; short: string }[] = [
  { id: 'cosmos', label: 'Космос', short: '✦' },
  { id: 'pastel', label: 'Пастель', short: '☁' },
];

export function ThemeToggle() {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);

  return (
    <div className="theme-toggle" role="group" aria-label="Тема оформления">
      {OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          className={`theme-toggle__btn${theme === opt.id ? ' theme-toggle__btn--active' : ''}`}
          aria-pressed={theme === opt.id}
          aria-label={opt.label}
          title={opt.label}
          onClick={() => setTheme(opt.id)}
        >
          <span className="theme-toggle__icon" aria-hidden>{opt.short}</span>
          <span className="theme-toggle__label">{opt.label}</span>
        </button>
      ))}
    </div>
  );
}
