import type {
  Habit,
  HabitRecurrence,
  HabitWidgetConfig,
  LifeAlert,
  UserProfile,
} from '@shared/types';

export interface WidgetDayProgress {
  current_value: number;
  running: boolean;
  timer_started_at: string | null;
  session_target: number | null;
}

export interface StoredHabit {
  id: string;
  title: string;
  description: string;
  lives: number;
  total_days: number;
  archived: boolean;
  failed: boolean;
  recurrence: HabitRecurrence;
  widget_config: HabitWidgetConfig;
  created_at: string;
  last_update_date: string;
  history: string[];
  life_evaluations: Record<string, boolean>;
  widget_progress: Record<string, WidgetDayProgress>;
}

export interface StoredUser {
  id: number;
  first_name: string;
  last_name: string;
  username: string;
  photo_url: string;
  timezone: string;
  freeze_days: number;
  telegram_id: number;
}

export interface DayScores {
  score?: number | null;
  wellbeing_score?: number | null;
  mood_score?: number | null;
  checklist_habit_ids?: string[];
}

export interface StoredAlert extends LifeAlert {
  read: boolean;
}

export interface AppData {
  meta: { version: number; created_at: string };
  user: StoredUser;
  habits: StoredHabit[];
  productivity: Record<string, DayScores>;
  alerts: StoredAlert[];
  nextAlertId: number;
}

export type { Habit, UserProfile };
