import './Alien.css';

/**
 * Пиксель-арт инопланетянин в позе лотоса.
 * Картинка лежит в /public/alien.png. Анимация — спокойное «дыхание».
 */
export function Alien() {
  return (
    <div className="alien" aria-hidden>
      <div className="alien__aura" />
      <img className="alien__img" src="/alien.png" alt="" draggable={false} />
    </div>
  );
}
