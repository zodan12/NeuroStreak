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
          <button type="button" className="bottom-nav__add" onClick={onAdd} aria-label="Добавить привычку">
            <span className="bottom-nav__add-lava" aria-hidden>
              <span className="lava-blob lava-blob--1" />
              <span className="lava-blob lava-blob--2" />
              <span className="lava-blob lava-blob--3" />
              <span className="lava-blob lava-blob--4" />
            </span>
            <PlusIcon />
          </button>
        </div>

        <button type="button" className="bottom-nav__secondary" aria-label="Календарь" disabled>
          <CalendarIcon />
        </button>
        <button type="button" className="bottom-nav__secondary" onClick={onStats} aria-label="Статистика">
          <ChartIcon />
        </button>
      </div>
    </nav>
  );
}
