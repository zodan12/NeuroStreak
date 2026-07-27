import { useThemeStore } from '@/store/themeStore';
import { PastelBackground } from './PastelBackground';
import { PlanetsBackground } from './PlanetsBackground';

/** Декоративный фон Lumora — зависит от темы. */
export function ThemeBackground() {
  const theme = useThemeStore((s) => s.theme);
  if (theme === 'pastel') return <PastelBackground />;
  return <PlanetsBackground />;
}
