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

export interface Habit {
  id: string;
  title: string;
  description: string;
  lives: number;
  days_passed: number;
  total_days: number;
  percent: number;
  archived: boolean;
}

export interface CreateHabitRequest {
  title: string;
  total_days?: number;
}

export interface UpdateHabitRequest {
  title: string;
  description: string;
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
