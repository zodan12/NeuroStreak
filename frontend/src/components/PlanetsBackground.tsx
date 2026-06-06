import './PlanetsBackground.css';

const PLANET_SCENE = '/planets/aurora-violet-scene.png';

/** Cosmos-фон: PNG-сцена на весь экран, планета с левым краем у центра (mobile). */
export function PlanetsBackground() {
  return (
    <div className="cosmos-scene" aria-hidden>
      <div className="cosmos-scene__canvas">
        <img
          className="cosmos-scene__image"
          src={PLANET_SCENE}
          alt=""
          draggable={false}
          decoding="async"
          fetchPriority="low"
        />
        <span className="cosmos-scene__glow" />
      </div>
    </div>
  );
}
