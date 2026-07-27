import { SnowflakeIcon } from './Icons';
import { ThemeToggle } from './ThemeToggle';
import './Header.css';

interface HeaderProps {
  displayName: string;
  initials: string;
  photoUrl: string;
  freezeDays?: number;
}

export function Header({ displayName, initials, photoUrl, freezeDays = 0 }: HeaderProps) {
  return (
    <header className="header">
      <div className="header__brand">
        <h1 className="header__title">Lumora</h1>
        <p className="header__tagline">created for You</p>
      </div>

      <div className="header__actions">
        <ThemeToggle />

        <span
          className="header__freeze glass-pill"
          aria-label={`Страховки серии: ${freezeDays}`}
          title="Общие заморозки на все привычки"
        >
          <SnowflakeIcon size={14} className="header__freeze-icon" />
          <span>{freezeDays}</span>
        </span>

        <button type="button" className="header__avatar" aria-label={displayName}>
          {photoUrl ? (
            <img src={photoUrl} alt="" className="header__avatar-img" referrerPolicy="no-referrer" />
          ) : (
            <span className="header__avatar-fallback">{initials}</span>
          )}
        </button>
      </div>
    </header>
  );
}
