import type { CreateHabitRequest, Habit, SyncUserRequest, UserProfile } from '@/types';
import { HABIT_CONFLICT_CODE } from '@/types';

const API_BASE = import.meta.env.VITE_API_URL ?? '';

export class ApiError extends Error {
  code?: string;
  status: number;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }

  get isHabitDuplicate(): boolean {
    return this.code === HABIT_CONFLICT_CODE;
  }
}

function initDataHeader(): HeadersInit {
  const initData = window.Telegram?.WebApp?.initData ?? '';
  return initData ? { 'X-Telegram-Init-Data': initData } : {};
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...initDataHeader(),
      ...options.headers,
    },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(body.error ?? 'Request failed', res.status, body.code);
  }
  return body as T;
}

export const api = {
  syncUser: (data?: SyncUserRequest) =>
    request<UserProfile>('/api/v1/users/sync', {
      method: 'POST',
      body: JSON.stringify(data ?? {}),
    }),

  getMe: () => request<UserProfile>('/api/v1/users/me'),

  listHabits: () => request<Habit[]>('/api/v1/habits'),

  getPresets: () => request<string[]>('/api/v1/habits/presets'),

  createHabit: (data: CreateHabitRequest) =>
    request<Habit>('/api/v1/habits', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteHabit: (id: string) =>
    request<void>(`/api/v1/habits/${id}`, { method: 'DELETE' }),
};
