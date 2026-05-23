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
  lives: number;
  days_passed: number;
  total_days: number;
  percent: number;
  archived: boolean;
}

export interface CreateHabitRequest {
  title: string;
}

export interface UpdateHabitRequest {
  title?: string;
}

export interface SyncUserRequest {
  timezone?: string;
}

export interface ApiError {
  error: string;
  code?: string;
}

export const HABIT_CONFLICT_CODE = 'habit_exists';
