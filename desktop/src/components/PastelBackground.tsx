import './PastelBackground.css';

/** Мягкий пастельный фон — peach / lavender / sky blobs. */
export function PastelBackground() {
  return (
    <div className="pastel-scene" aria-hidden>
      <div className="pastel-scene__base" />
      <div className="pastel-blob pastel-blob--1" />
      <div className="pastel-blob pastel-blob--2" />
      <div className="pastel-blob pastel-blob--3" />
      <div className="pastel-blob pastel-blob--4" />
    </div>
  );
}
