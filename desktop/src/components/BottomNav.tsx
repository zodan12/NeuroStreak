import { type KeyboardEvent, type ReactNode } from 'react';
import { CalendarIcon, ChartIcon, CheckIcon, PlusIcon } from './Icons';
import './BottomNav.css';

interface BottomNavProps {
  onChecklist: () => void;
  onAdd: () => void;
  onCalendar: () => void;
  onStats: () => void;
}

function NavGlassButton({
  className,
  label,
  disabled,
  onClick,
  children,
}: {
  className: string;
  label: string;
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (disabled || !onClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <article
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={`bottom-nav__btn habit-card glass-surface ${className}`}
      onClick={disabled ? undefined : onClick}
      onKeyDown={handleKeyDown}
    >
      <span className="glass-edge" aria-hidden />
      {children}
    </article>
  );
}

export function BottomNav({ onChecklist, onAdd, onCalendar, onStats }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Основная навигация">
      <div className="bottom-nav__inner">
        <div className="bottom-nav__center">
          <NavGlassButton className="bottom-nav__secondary" label="Чек-лист дня" onClick={onChecklist}>
            <CheckIcon size={24} strokeWidth={2.5} className="bottom-nav__icon" />
          </NavGlassButton>

          <NavGlassButton className="bottom-nav__add" label="Добавить привычку" onClick={onAdd}>
            <PlusIcon size={28} strokeWidth={2.6} className="bottom-nav__icon" />
          </NavGlassButton>
        </div>

        <div className="bottom-nav__right">
          <NavGlassButton className="bottom-nav__secondary" label="Календарь" onClick={onCalendar}>
            <CalendarIcon size={24} strokeWidth={2.4} className="bottom-nav__icon" />
          </NavGlassButton>

          <NavGlassButton className="bottom-nav__secondary" label="Статистика" onClick={onStats}>
            <ChartIcon size={24} strokeWidth={2.6} className="bottom-nav__icon" />
          </NavGlassButton>
        </div>
      </div>
    </nav>
  );
}
