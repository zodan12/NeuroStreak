import './PlanetsBackground.css';

/** Фон Lumora: движущиеся цветные орбы на глубоком тёмном фоне. */
export function PlanetsBackground() {
  return (
    <div className="orbs-scene" aria-hidden>
      <div className="orb orb--1" />
      <div className="orb orb--2" />
      <div className="orb orb--3" />
      <div className="orb orb--4" />
      <div className="orb orb--5" />
      <div className="orb orb--6" />
    </div>
  );
}
