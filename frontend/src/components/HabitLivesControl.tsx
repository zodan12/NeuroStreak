import type { LifeRestoreInfo } from '@/types';
import { HeartFilledIcon, HeartOutlineIcon } from './Icons';
import './HabitLivesControl.css';

interface HabitLivesControlProps {
  lives: number;
  lifeRestore?: LifeRestoreInfo;
  size?: number;
  className?: string;
  onRestoreInfo?: () => void;
}

export function HabitLivesControl({
  lives,
  lifeRestore,
  size = 32,
  className = '',
  onRestoreInfo,
}: HabitLivesControlProps) {
  const canShowRestore = lives < 2 && lifeRestore?.active;
  const clickable = canShowRestore && onRestoreInfo;

  const inner = (
    <>
      {Array.from({ length: 2 }).map((_, i) =>
        i < lives ? (
          <HeartFilledIcon key={i} size={size} className="habit-lives__heart habit-lives__heart--alive" />
        ) : (
          <HeartOutlineIcon key={i} size={size} className="habit-lives__heart habit-lives__heart--dead" />
        ),
      )}
    </>
  );

  if (!clickable) {
    return (
      <div className={`habit-lives habit-lives--full ${className}`} aria-label={`Жизни: ${lives} из 2`}>
        {inner}
      </div>
    );
  }

  return (
    <button
      type="button"
      className={`habit-lives habit-lives--clickable ${className}`}
      aria-label={`Жизни: ${lives} из 2. Нажмите, чтобы узнать время восстановления`}
      onClick={(e) => {
        e.stopPropagation();
        onRestoreInfo?.();
      }}
    >
      {inner}
    </button>
  );
}

export function formatLifeRestore(restore?: LifeRestoreInfo): string {
  if (!restore?.active) return '';
  return `${restore.days} д. ${restore.hours} ч. ${restore.minutes} мин.`;
}
