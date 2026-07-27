import { useId } from 'react';

type IconProps = { size?: number; className?: string; strokeWidth?: number };

export function BellIcon({ size = 20, className, strokeWidth = 1.8 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M12 3a5 5 0 0 0-5 5v2.5c0 .7-.2 1.4-.6 2L5 14.5h14l-1.4-2c-.4-.6-.6-1.3-.6-2V8a5 5 0 0 0-5-5Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path d="M10 18a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function PlusIcon({ size = 28, className, strokeWidth = 2.2 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function CheckIcon({ size = 24, className, strokeWidth = 2.4 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M5 12.5 9.5 17 19 7"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CalendarIcon({ size = 22, className, strokeWidth = 2 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M8 3v4M16 3v4M4 10h16" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function ChartIcon({ size = 22, className, strokeWidth = 2.2 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M6 18V10M12 18V6M18 18V13" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export function HeartIcon({ size = 14, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 21s-7-4.5-9.2-8.8C.8 9.2 3.6 5 7.5 5c2 0 3.2 1.2 4.5 2.8C13.3 6.2 14.5 5 16.5 5c3.9 0 6.7 4.2 4.7 7.2C19 16.5 12 21 12 21Z" />
    </svg>
  );
}

const HEART_SHAPE =
  'M12 20.8s-7-4.35-9.15-8.45C.95 9.05 3.65 5 7.35 5c1.85 0 3.05 1.05 4.15 2.55.55.7 1 .95 1.5.95s.95-.25 1.5-.95C15.6 6.05 16.8 5 18.65 5 22.35 5 25.05 9.05 21.15 12.35 19 16.45 12 20.8 12 20.8Z';

/** Заполненное сердце — объём, градиент, блики (premium). */
export function HeartFilledIcon({ size = 16, className }: IconProps) {
  const uid = useId().replace(/:/g, '');
  const body = `heart-body-${uid}`;
  const shine = `heart-shine-${uid}`;
  const depth = `heart-depth-${uid}`;
  const rim = `heart-rim-${uid}`;

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <defs>
        <radialGradient id={body} cx="38%" cy="32%" r="68%" fx="32%" fy="26%">
          <stop offset="0%" stopColor="#ffb4b4" />
          <stop offset="28%" stopColor="#ff5c5c" />
          <stop offset="58%" stopColor="#ef4444" />
          <stop offset="82%" stopColor="#c81e1e" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </radialGradient>
        <linearGradient id={shine} x1="6" y1="5" x2="14" y2="13" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={depth} x1="12" y1="10" x2="12" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#450a0a" stopOpacity="0" />
          <stop offset="100%" stopColor="#450a0a" stopOpacity="0.42" />
        </linearGradient>
        <linearGradient id={rim} x1="5" y1="5" x2="19" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fecaca" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0.35" />
        </linearGradient>
      </defs>

      {/* Тень под сердцем */}
      <path
        d={HEART_SHAPE}
        fill="#450a0a"
        opacity="0.35"
        transform="translate(0.6 1.1)"
      />

      {/* Основной объём */}
      <path d={HEART_SHAPE} fill={`url(#${body})`} />

      {/* Затемнение снизу для глубины */}
      <path d={HEART_SHAPE} fill={`url(#${depth})`} />

      {/* Блик на левой доле */}
      <ellipse cx="8.6" cy="8.8" rx="3.2" ry="2.1" fill={`url(#${shine})`} transform="rotate(-28 8.6 8.8)" />

      {/* Малый блик справа */}
      <ellipse cx="14.8" cy="9.6" rx="1.5" ry="1" fill="#ffffff" opacity="0.22" transform="rotate(-18 14.8 9.6)" />

      {/* Контур / rim light */}
      <path
        d={HEART_SHAPE}
        fill="none"
        stroke={`url(#${rim})`}
        strokeWidth="0.65"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Пустое сердце — стеклянный контур с лёгкой глубиной. */
export function HeartOutlineIcon({ size = 16, className }: IconProps) {
  const uid = useId().replace(/:/g, '');
  const glass = `heart-glass-${uid}`;
  const strokeGrad = `heart-stroke-${uid}`;

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <defs>
        <linearGradient id={glass} x1="12" y1="5" x2="12" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id={strokeGrad} x1="6" y1="5" x2="18" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0.38)" />
          <stop offset="55%" stopColor="rgba(255,255,255,0.16)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.08)" />
        </linearGradient>
      </defs>

      <path d={HEART_SHAPE} fill={`url(#${glass})`} />

      {/* Внутренняя тень */}
      <path
        d="M12 19.2s-5.2-3.1-7-6.2c-1.4-2.5.6-5.2 3.2-5.2 1.2 0 2 0.65 2.8 1.55.45.55.75.75 1.2.75s.75-.2 1.2-.75c.8-.9 1.6-1.55 2.8-1.55 2.6 0 4.6 2.7 3.2 5.2-1.8 3.1-7 6.2-7 6.2Z"
        fill="#000000"
        opacity="0.22"
      />

      <path
        d={HEART_SHAPE}
        fill="none"
        stroke={`url(#${strokeGrad})`}
        strokeWidth="1.15"
        strokeLinejoin="round"
      />

      {/* Тонкий верхний блик по контуру */}
      <path
        d="M7.8 7.2c1-1.15 2.1-1.7 3.4-1.7"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function WarningIcon({ size = 20, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M12 3 2 20h20L12 3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M12 10v4M12 17h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function SnowflakeIcon({ size = 16, className, strokeWidth = 1.9 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M12 3v18M4.5 7.5l15 9M4.5 16.5l15-9" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      <path d="m12 3 1.8 1.8M12 3 10.2 4.8M12 21l1.8-1.8M12 21l-1.8-1.8M4.5 7.5l2.45.65M4.5 7.5l.65 2.45M19.5 16.5l-2.45-.65M19.5 16.5l-.65-2.45M4.5 16.5l2.45-.65M4.5 16.5l.65-2.45M19.5 7.5l-2.45.65M19.5 7.5l-.65 2.45" stroke="currentColor" strokeWidth={strokeWidth - 0.2} strokeLinecap="round" />
    </svg>
  );
}

export function PencilIcon({ size = 20, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="m13.5 6.5 3 3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SettingsIcon({ size = 20, className, strokeWidth = 1.8 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M12 8.25a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
      />
      <path
        d="M19.4 13.5a1.1 1.1 0 0 0 .22 1.21l.04.04a1.8 1.8 0 1 1-2.55 2.55l-.04-.04a1.1 1.1 0 0 0-1.21-.22 1.1 1.1 0 0 0-.66 1.01V18.2a1.8 1.8 0 1 1-3.6 0v-.06a1.1 1.1 0 0 0-.72-1.03 1.1 1.1 0 0 0-1.21.22l-.04.04a1.8 1.8 0 1 1-2.55-2.55l.04-.04a1.1 1.1 0 0 0 .22-1.21 1.1 1.1 0 0 0-1.01-.66H5.8a1.8 1.8 0 1 1 0-3.6h.06a1.1 1.1 0 0 0 1.03-.72 1.1 1.1 0 0 0-.22-1.21l-.04-.04a1.8 1.8 0 1 1 2.55-2.55l.04.04a1.1 1.1 0 0 0 1.21.22h.02a1.1 1.1 0 0 0 .64-1.01V5.8a1.8 1.8 0 1 1 3.6 0v.06a1.1 1.1 0 0 0 .66 1.01h.02a1.1 1.1 0 0 0 1.21-.22l.04-.04a1.8 1.8 0 0 1 2.55 2.55l-.04.04a1.1 1.1 0 0 0-.22 1.21v.02a1.1 1.1 0 0 0 1.01.64h.06a1.8 1.8 0 1 1 0 3.6h-.06a1.1 1.1 0 0 0-1.01.66Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CloseIcon({ size = 22, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function ChevronLeftIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M15 6l-6 6 6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronRightIcon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M9 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
