/** Shared API types between frontend and backend */

export interface UserProfile {
  id: number;
  telegram_id: number;
  first_name: string;
  last_name: string;
  username: string;
  photo_url: string;
  timezone: string;
}

export type RecurrenceKind =
  | 'daily'
  | 'weekly_fixed'
  | 'monthly_fixed'
  | 'interval'
  | 'weekly_quota';

export interface HabitRecurrence {
  kind: RecurrenceKind;
  week_days?: number[];
  month_days?: number[];
  interval_days?: number;
  interval_shift?: boolean;
  weekly_target?: number;
}

export type HabitWidgetKind = 'none' | 'counter' | 'timer';

export interface HabitWidgetConfig {
  kind: HabitWidgetKind;
  target?: number;
}

export interface HabitWidgetToday {
  date: string;
  current_value: number;
  effective_value: number;
  target: number;
  remaining_value: number;
  running: boolean;
  timer_started_at?: string;
  target_reached: boolean;
}

export interface Habit {
  id: string;
  title: string;
  description: string;
  lives: number;
  days_passed: number;
  total_days: number;
  percent: number;
  archived: boolean;
  recurrence: HabitRecurrence;
  recurrence_label: string;
  life_restore: LifeRestoreInfo;
  due_today: boolean;
  completed_today: boolean;
  widget_config: HabitWidgetConfig;
  widget_today?: HabitWidgetToday | null;
}

export interface LifeRestoreInfo {
  active: boolean;
  restore_at?: string;
  days: number;
  hours: number;
  minutes: number;
}

export interface LifeAlert {
  id: number;
  habit_id: string;
  title: string;
  message: string;
}

export interface CreateHabitRequest {
  title: string;
  total_days?: number;
  recurrence?: HabitRecurrence;
  widget_config?: HabitWidgetConfig;
}

export interface UpdateHabitRequest {
  title: string;
  description: string;
  widget_config?: HabitWidgetConfig;
}

export type HabitWidgetAction = 'increment' | 'start' | 'stop' | 'sync';

export interface UpdateHabitWidgetProgressRequest {
  action: HabitWidgetAction;
  delta?: number;
}

export interface HabitPreset {
  id: string;
  title: string;
  description?: string;
  total_days?: number;
  recurrence?: HabitRecurrence;
  widget_config?: HabitWidgetConfig;
}

export const ALREADY_RATED_CODE = 'already_rated_today';

export interface SyncUserRequest {
  timezone?: string;
}

export interface ApiError {
  error: string;
  code?: string;
}

export const HABIT_CONFLICT_CODE = 'habit_exists';

export type ProductivityPeriod = 'week' | 'two_weeks' | 'month';

export interface ProductivityPoint {
  date: string;
  score: number | null;
  wellbeing_score?: number | null;
  mood_score?: number | null;
  is_today: boolean;
}

export interface MonthOption {
  year: number;
  month: number;
  label: string;
}

export interface ProductivityStats {
  period: ProductivityPeriod;
  year?: number;
  month?: number;
  week_offset?: number;
  from: string;
  to: string;
  today: string;
  today_score?: number | null;
  today_wellbeing?: number | null;
  today_mood?: number | null;
  points: ProductivityPoint[];
}

export interface ProductivityMonthsResponse {
  months: MonthOption[];
}

export interface SaveProductivityRequest {
  score: number;
}

export interface SaveProductivityResponse {
  date: string;
  score: number;
}

export interface ChecklistHabitItem {
  id: string;
  title: string;
  completed_today: boolean;
  due_today: boolean;
}

export interface TodayChecklist {
  date: string;
  habits: ChecklistHabitItem[];
  productivity_score?: number | null;
  wellbeing_score?: number | null;
  mood_score?: number | null;
}

export interface SaveChecklistRequest {
  completed_habit_ids: string[];
  productivity_score: number;
  wellbeing_score: number;
  mood_score: number;
}

export interface SaveChecklistResponse {
  date: string;
  productivity_score: number;
  wellbeing_score: number;
  mood_score: number;
}
