import { useRef } from 'react';
import './TimerWheelPicker.css';

interface TimerWheelPickerProps {
  hours: number;
  minutes: number;
  seconds: number;
  onChange: (next: { hours: number; minutes: number; seconds: number }) => void;
}

type PartKey = 'hours' | 'minutes' | 'seconds';

interface ColumnDef {
  key: PartKey;
  label: string;
  value: number;
  max: number;
  gridColumn: number;
}

const SWIPE_THRESHOLD_PX = 18;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function wrap(value: number, max: number): number {
  const span = max + 1;
  return ((value % span) + span) % span;
}

export function TimerWheelPicker({ hours, minutes, seconds, onChange }: TimerWheelPickerProps) {
  const touchStartY = useRef<number | null>(null);
  const activeColumn = useRef<PartKey | null>(null);

  const columns: ColumnDef[] = [
    { key: 'hours', label: 'ч.', value: hours, max: 99, gridColumn: 1 },
    { key: 'minutes', label: 'мин.', value: minutes, max: 59, gridColumn: 3 },
    { key: 'seconds', label: 'сек.', value: seconds, max: 59, gridColumn: 5 },
  ];

  const step = (key: PartKey, delta: number) => {
    const col = columns.find((c) => c.key === key);
    if (!col) return;
    const nextValue = wrap(col.value + delta, col.max);
    onChange({
      hours: key === 'hours' ? nextValue : hours,
      minutes: key === 'minutes' ? nextValue : minutes,
      seconds: key === 'seconds' ? nextValue : seconds,
    });
  };

  const onWheel = (key: PartKey) => (e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    step(key, e.deltaY < 0 ? 1 : -1);
  };

  const onTouchStart = (key: PartKey) => (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0]?.clientY ?? null;
    activeColumn.current = key;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const key = activeColumn.current;
    activeColumn.current = null;
    const startY = touchStartY.current;
    touchStartY.current = null;
    if (key == null || startY == null) return;
    const endY = e.changedTouches[0]?.clientY;
    if (endY == null) return;
    const delta = startY - endY;
    if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;
    step(key, delta > 0 ? 1 : -1);
  };

  const onKeyDown = (key: PartKey) => (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      step(key, 1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      step(key, -1);
    }
  };

  return (
    <div className="timer-wheel">
      <div className="timer-wheel__grid">
        {columns.map((col) => (
          <span
            key={`label-${col.key}`}
            className="timer-wheel__label"
            style={{ gridColumn: col.gridColumn, gridRow: 1 }}
          >
            {col.label}
          </span>
        ))}

        {columns.map((col) => (
          <span
            key={`prev-${col.key}`}
            className="timer-wheel__value timer-wheel__value--dim"
            style={{ gridColumn: col.gridColumn, gridRow: 2 }}
          >
            {pad2(wrap(col.value - 1, col.max))}
          </span>
        ))}

        <span className="timer-wheel__colon" style={{ gridColumn: 2, gridRow: 3 }} aria-hidden>:</span>
        {columns.map((col) => (
          <div
            key={`active-${col.key}`}
            className="timer-wheel__column-body"
            style={{ gridColumn: col.gridColumn, gridRow: 3 }}
            onWheel={onWheel(col.key)}
            onTouchStart={onTouchStart(col.key)}
            onTouchEnd={onTouchEnd}
            role="slider"
            aria-valuenow={col.value}
            aria-valuemin={0}
            aria-valuemax={col.max}
            aria-label={col.label}
            tabIndex={0}
            onKeyDown={onKeyDown(col.key)}
          >
            <span className="timer-wheel__value timer-wheel__value--active">{pad2(col.value)}</span>
          </div>
        ))}
        <span className="timer-wheel__colon" style={{ gridColumn: 4, gridRow: 3 }} aria-hidden>:</span>

        {columns.map((col) => (
          <span
            key={`next-${col.key}`}
            className="timer-wheel__value timer-wheel__value--dim"
            style={{ gridColumn: col.gridColumn, gridRow: 4 }}
          >
            {pad2(wrap(col.value + 1, col.max))}
          </span>
        ))}
      </div>
    </div>
  );
}

export function timerPartsToSeconds(hours: number, minutes: number, seconds: number): number {
  return hours * 3600 + minutes * 60 + seconds;
}

export function secondsToTimerParts(totalSeconds: number): { hours: number; minutes: number; seconds: number } {
  const clamped = Math.max(0, Math.round(totalSeconds));
  return {
    hours: Math.floor(clamped / 3600),
    minutes: Math.floor((clamped % 3600) / 60),
    seconds: clamped % 60,
  };
}
