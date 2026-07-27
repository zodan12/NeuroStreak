import { useId } from 'react';
import './TimerCircularProgress.css';

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

interface TimerCircularProgressProps {
  remainingSeconds: number;
  totalSeconds: number;
  size?: number;
}

export function TimerCircularProgress({
  remainingSeconds,
  totalSeconds,
  size = 200,
}: TimerCircularProgressProps) {
  const uid = useId();
  const gradId = `timer-ring-grad-${uid}`;
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = Math.max(totalSeconds, 1);
  const progress = Math.min(1, Math.max(0, remainingSeconds / safeTotal));
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="timer-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00d4ff" />
            <stop offset="55%" stopColor="#00e8b0" />
            <stop offset="100%" stopColor="#50e8a8" />
          </linearGradient>
        </defs>
        <circle
          className="timer-ring__track"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
        />
        <circle
          className="timer-ring__progress"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          stroke={`url(#${gradId})`}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="timer-ring__time" aria-live="polite">
        {formatCountdown(remainingSeconds)}
      </span>
    </div>
  );
}
