import type {
  CreateHabitRequest,
  Habit,
  ProductivityMonthsResponse,
  ProductivityPeriod,
  ProductivityStats,
  SaveProductivityRequest,
  SaveProductivityResponse,
  SaveChecklistRequest,
  SaveChecklistResponse,
  SyncUserRequest,
  TodayChecklist,
  HabitPreset,
  UpdateHabitWidgetProgressRequest,
  UpdateHabitRequest,
  UserProfile,
} from '@/types';
import { ALREADY_RATED_CODE, HABIT_CONFLICT_CODE } from '@/types';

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

  get isAlreadyRated(): boolean {
    return this.code === ALREADY_RATED_CODE;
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

  getHabit: (id: string) => request<Habit>(`/api/v1/habits/${id}`),

  updateHabit: (id: string, data: UpdateHabitRequest) =>
    request<Habit>(`/api/v1/habits/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  updateHabitWidgetToday: (id: string, data: UpdateHabitWidgetProgressRequest) =>
    request<Habit>(`/api/v1/habits/${id}/widget/today`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  getPresets: () => request<HabitPreset[]>('/api/v1/habits/presets'),

  createHabit: (data: CreateHabitRequest) =>
    request<Habit>('/api/v1/habits', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteHabit: (id: string) =>
    request<void>(`/api/v1/habits/${id}`, { method: 'DELETE' }),

  getLifeAlerts: () => request<import('@/types').LifeAlert[]>('/api/v1/habits/life-alerts'),

  dismissLifeAlerts: (ids: number[]) =>
    request<void>('/api/v1/habits/life-alerts/dismiss', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    }),

  getProductivityMonths: () =>
    request<ProductivityMonthsResponse>('/api/v1/productivity/months'),

  getProductivityStats: (
    period: ProductivityPeriod,
    year?: number,
    month?: number,
    weekOffset?: number,
  ) => {
    const params = new URLSearchParams({ period });
    if (year) params.set('year', String(year));
    if (month) params.set('month', String(month));
    if (weekOffset && weekOffset > 0) params.set('week_offset', String(weekOffset));
    return request<ProductivityStats>(`/api/v1/productivity/stats?${params}`);
  },

  saveTodayProductivity: (data: SaveProductivityRequest) =>
    request<SaveProductivityResponse>('/api/v1/productivity/today', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getChecklistToday: () => request<TodayChecklist>('/api/v1/checklist/today'),

  saveChecklistToday: (data: SaveChecklistRequest) =>
    request<SaveChecklistResponse>('/api/v1/checklist/today', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
