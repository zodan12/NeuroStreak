import './Header.css';

interface HeaderProps {
  displayName: string;
  initials: string;
  photoUrl: string;
}

export function Header({ displayName, initials, photoUrl }: HeaderProps) {
  return (
    <header className="header">
      <h1 className="header__title">NeuroStreak</h1>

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
