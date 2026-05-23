import { BellIcon } from './Icons';
import './Header.css';

interface HeaderProps {
  displayName: string;
  initials: string;
  photoUrl: string;
}

export function Header({ displayName, initials, photoUrl }: HeaderProps) {
  return (
    <header className="header">
      <div className="header__brand">
        <h1 className="header__title">Daygrid</h1>
        <button type="button" className="header__bell" aria-label="Уведомления">
          <BellIcon />
          <span className="header__bell-dot" />
        </button>
      </div>

      <button type="button" className="header__avatar" aria-label={displayName}>
        {photoUrl ? (
          <img src={photoUrl} alt="" className="header__avatar-img" referrerPolicy="no-referrer" />
        ) : (
          <span className="header__avatar-fallback">{initials}</span>
        )}
      </button>
    </header>
  );
}
