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
        <h1 className="header__title">Lumora</h1>
        <p className="header__tagline">created for You</p>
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
