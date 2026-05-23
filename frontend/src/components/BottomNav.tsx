import { CalendarIcon, ChartIcon, PlusIcon } from './Icons';
import './BottomNav.css';

interface BottomNavProps {
  onAdd: () => void;
}

export function BottomNav({ onAdd }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Основная навигация">
      <div className="bottom-nav__inner">
        <div className="bottom-nav__spacer" />
        <button type="button" className="bottom-nav__add" onClick={onAdd} aria-label="Добавить привычку">
          <PlusIcon />
        </button>
        <button type="button" className="bottom-nav__secondary" aria-label="Календарь" disabled>
          <CalendarIcon />
        </button>
        <button type="button" className="bottom-nav__secondary" aria-label="Статистика" disabled>
          <ChartIcon />
        </button>
      </div>
    </nav>
  );
}
