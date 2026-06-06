import { CalendarIcon, ChartIcon, PlusIcon } from './Icons';
import './BottomNav.css';

interface BottomNavProps {
  onAdd: () => void;
  onStats: () => void;
}

export function BottomNav({ onAdd, onStats }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Основная навигация">
      <div className="bottom-nav__inner">
        <div className="bottom-nav__spacer" />

        <div className="bottom-nav__add-wrap">
          <button
            type="button"
            className="bottom-nav__add"
            onClick={onAdd}
            aria-label="Добавить привычку"
          >
            <span className="bottom-nav__add-ring" aria-hidden />
            <span className="bottom-nav__add-glass" aria-hidden />
            <PlusIcon size={24} />
          </button>
        </div>

        <button
          type="button"
          className="bottom-nav__secondary"
          aria-label="Календарь"
          disabled
        >
          <span className="bottom-nav__secondary-glass" aria-hidden />
          <CalendarIcon size={20} />
        </button>
        <button
          type="button"
          className="bottom-nav__secondary"
          onClick={onStats}
          aria-label="Статистика"
        >
          <span className="bottom-nav__secondary-glass" aria-hidden />
          <ChartIcon size={20} />
        </button>
      </div>
    </nav>
  );
}
