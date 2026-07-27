import { ALREADY_RATED_CODE, HABIT_CONFLICT_CODE } from '@shared/types';
import type {
  CreateHabitRequest,
  Habit,
  HabitCalendarStats,
  HabitPreset,
  HeatmapStats,
  LifeAlert,
  ProductivityMonthsResponse,
  ProductivityPeriod,
  ProductivityStats,
  SaveChecklistRequest,
  SaveChecklistResponse,
  SaveProductivityRequest,
  SaveProductivityResponse,
  SyncUserRequest,
  TodayChecklist,
  UpdateHabitRequest,
  UpdateHabitWidgetProgressRequest,
  UserProfile,
} from '@shared/types';
import { evaluateMissedDays, MAX_LIVES } from '@/domain/lives';
import { newId, toHabitResponse } from '@/domain/mapper';
import { HABIT_PRESETS } from '@/domain/presets';
import { isDueOnCalendarDay } from '@/domain/recurrence';
import {
  buildHabitCalendar,
  buildHeatmap,
  buildMonths,
  buildProductivity,
  defaultUserTimezone,
} from '@/domain/stats';
import type { AppData, DayScores, StoredHabit, StoredUser } from '@/domain/types';
import { applyWidgetAction, normalizeWidgetConfig, widgetDayComplete } from '@/domain/widgets';
import { todayStr } from '@/domain/dates';
import { ensureStorageReady, readJsonFile, writeJsonFile } from '@/platform/storage';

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

function defaultUser(): StoredUser {
  return {
    id: 1,
    telegram_id: 0,
    first_name: 'Пользователь',
    last_name: '',
    username: 'local',
    photo_url: '',
    timezone: defaultUserTimezone(),
    freeze_days: 2,
  };
}

function emptyData(): AppData {
  const now = new Date().toISOString();
  return {
    meta: { version: 1, created_at: now },
    user: defaultUser(),
    habits: [],
    productivity: {},
    alerts: [],
    nextAlertId: 1,
  };
}

let cache: AppData | null = null;
let loadPromise: Promise<AppData> | null = null;

async function persist(data: AppData): Promise<void> {
  await Promise.all([
    writeJsonFile('meta.json', data.meta),
    writeJsonFile('user.json', data.user),
    writeJsonFile('habits.json', data.habits),
    writeJsonFile('productivity.json', data.productivity),
    writeJsonFile('alerts.json', { nextAlertId: data.nextAlertId, items: data.alerts }),
  ]);
  cache = data;
}

async function load(): Promise<AppData> {
  if (cache) return cache;
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    await ensureStorageReady();
    const meta = await readJsonFile<AppData['meta']>('meta.json');
    const user = await readJsonFile<StoredUser>('user.json');
    const habits = await readJsonFile<StoredHabit[]>('habits.json');
    const productivity = await readJsonFile<Record<string, DayScores>>('productivity.json');
    const alertsFile = await readJsonFile<{ nextAlertId: number; items: AppData['alerts'] }>('alerts.json');

    const data: AppData = {
      meta: meta ?? emptyData().meta,
      user: user ?? defaultUser(),
      habits: habits ?? [],
      productivity: productivity ?? {},
      alerts: alertsFile?.items ?? [],
      nextAlertId: alertsFile?.nextAlertId ?? 1,
    };
    if (!meta || !user) {
      await persist(data);
    }
    cache = data;
    return data;
  })();
  try {
    return await loadPromise;
  } finally {
    loadPromise = null;
  }
}

function toUserProfile(u: StoredUser): UserProfile {
  return {
    id: u.id,
    telegram_id: u.telegram_id,
    first_name: u.first_name,
    last_name: u.last_name,
    username: u.username,
    photo_url: u.photo_url,
    timezone: u.timezone,
    freeze_days: u.freeze_days,
  };
}

function findHabit(data: AppData, id: string): StoredHabit {
  const h = data.habits.find((x) => x.id === id);
  if (!h) throw new ApiError('Привычка не найдена', 404);
  return h;
}

function completeHabitDay(habit: StoredHabit, day: string): void {
  if (habit.failed) throw new ApiError('Привычка сгорела', 400);
  if (!habit.history.includes(day)) {
    habit.history.push(day);
    habit.history.sort();
  }
}

function uncompleteHabitDay(habit: StoredHabit, day: string): void {
  habit.history = habit.history.filter((d) => d !== day);
  delete habit.widget_progress[day];
}

export const api = {
  async syncUser(data?: SyncUserRequest): Promise<UserProfile> {
    const store = await load();
    if (data?.timezone) store.user.timezone = data.timezone;
    evaluateMissedDays(store);
    await persist(store);
    return toUserProfile(store.user);
  },

  async getMe(): Promise<UserProfile> {
    const store = await load();
    return toUserProfile(store.user);
  },

  async listHabits(): Promise<Habit[]> {
    const store = await load();
    evaluateMissedDays(store);
    await persist(store);
    return store.habits.filter((h) => !h.archived).map((h) => toHabitResponse(h));
  },

  async getHabit(id: string): Promise<Habit> {
    const store = await load();
    return toHabitResponse(findHabit(store, id));
  },

  async updateHabit(id: string, data: UpdateHabitRequest): Promise<Habit> {
    const store = await load();
    const habit = findHabit(store, id);
    if (habit.failed) throw new ApiError('Привычка сгорела', 400);
    habit.title = data.title.trim();
    habit.description = data.description ?? '';
    if (data.widget_config) {
      habit.widget_config = normalizeWidgetConfig(data.widget_config);
    }
    await persist(store);
    return toHabitResponse(habit);
  },

  async updateHabitWidgetToday(id: string, data: UpdateHabitWidgetProgressRequest): Promise<Habit> {
    const store = await load();
    const habit = findHabit(store, id);
    applyWidgetAction(habit, data);
    const day = todayStr();
    if (widgetDayComplete(habit, day)) {
      completeHabitDay(habit, day);
    }
    await persist(store);
    return toHabitResponse(habit);
  },

  async getHeatmap(year: number, month: number): Promise<HeatmapStats> {
    const store = await load();
    return buildHeatmap(store, year, month);
  },

  async getHabitCalendar(id: string, year: number, month: number): Promise<HabitCalendarStats> {
    const store = await load();
    return buildHabitCalendar(findHabit(store, id), year, month);
  },

  async getPresets(): Promise<HabitPreset[]> {
    return HABIT_PRESETS;
  },

  async createHabit(data: CreateHabitRequest): Promise<Habit> {
    const store = await load();
    const title = data.title.trim();
    if (!title) throw new ApiError('Укажите название', 400);
    if (store.habits.some((h) => !h.archived && h.title.toLowerCase() === title.toLowerCase())) {
      throw new ApiError('Такая привычка уже есть', 409, HABIT_CONFLICT_CODE);
    }
    const totalDays = Math.min(365, Math.max(1, data.total_days ?? 66));
    const today = todayStr();
    const habit: StoredHabit = {
      id: newId(),
      title,
      description: '',
      lives: MAX_LIVES,
      total_days: totalDays,
      archived: false,
      failed: false,
      recurrence: data.recurrence ?? { kind: 'daily' },
      widget_config: normalizeWidgetConfig(data.widget_config),
      created_at: today,
      last_update_date: today,
      history: [],
      life_evaluations: {},
      widget_progress: {},
    };
    store.habits.push(habit);
    await persist(store);
    return toHabitResponse(habit);
  },

  async deleteHabit(id: string): Promise<void> {
    const store = await load();
    const habit = findHabit(store, id);
    habit.archived = true;
    await persist(store);
  },

  async restartHabit(id: string): Promise<Habit> {
    const store = await load();
    const habit = findHabit(store, id);
    if (!habit.failed) throw new ApiError('Перезапуск только для сгоревших', 400);
    const today = todayStr();
    habit.failed = false;
    habit.lives = MAX_LIVES;
    habit.history = [];
    habit.life_evaluations = {};
    habit.widget_progress = {};
    habit.created_at = today;
    habit.last_update_date = today;
    await persist(store);
    return toHabitResponse(habit);
  },

  async getLifeAlerts(): Promise<LifeAlert[]> {
    const store = await load();
    evaluateMissedDays(store);
    await persist(store);
    return store.alerts
      .filter((a) => !a.read)
      .map(({ id, habit_id, title, message }) => ({ id, habit_id, title, message }));
  },

  async dismissLifeAlerts(ids: number[]): Promise<void> {
    const store = await load();
    const set = new Set(ids);
    for (const a of store.alerts) {
      if (set.has(a.id)) a.read = true;
    }
    await persist(store);
  },

  async getProductivityMonths(): Promise<ProductivityMonthsResponse> {
    const store = await load();
    return { months: buildMonths(store) };
  },

  async getProductivityStats(
    period: ProductivityPeriod,
    year?: number,
    month?: number,
    weekOffset?: number,
  ): Promise<ProductivityStats> {
    const store = await load();
    return buildProductivity(store, period, year, month, weekOffset ?? 0);
  },

  async saveTodayProductivity(data: SaveProductivityRequest): Promise<SaveProductivityResponse> {
    const store = await load();
    const day = todayStr();
    const score = Math.min(10, Math.max(1, data.score));
    store.productivity[day] = { ...(store.productivity[day] ?? {}), score };
    await persist(store);
    return { date: day, score };
  },

  async getChecklistToday(): Promise<TodayChecklist> {
    const store = await load();
    const day = todayStr();
    const prod = store.productivity[day];
    const savedIds = new Set(prod?.checklist_habit_ids ?? []);

    const all = store.habits
      .filter((h) => !h.archived && !h.failed)
      .map((h) => {
        const history = h.history.filter((x) => x <= day);
        const due = isDueOnCalendarDay(h.recurrence, day, h.created_at, history);
        const completed = h.history.includes(day);
        return { id: h.id, title: h.title, completed_today: completed, due_today: due };
      });

    const habits = all.filter((h) => h.due_today || h.completed_today || savedIds.has(h.id));

    return {
      date: day,
      habits,
      checklist_habit_ids: habits.map((h) => h.id),
      productivity_score: prod?.score ?? null,
      wellbeing_score: prod?.wellbeing_score ?? null,
      mood_score: prod?.mood_score ?? null,
    };
  },

  async saveChecklistToday(data: SaveChecklistRequest): Promise<SaveChecklistResponse> {
    const store = await load();
    const day = todayStr();
    const checklist = new Set(data.habit_ids);
    const completed = new Set(data.completed_habit_ids);

    for (const habit of store.habits) {
      if (habit.archived || habit.failed) continue;
      if (!checklist.has(habit.id)) continue;

      const want = completed.has(habit.id);
      const has = habit.history.includes(day);
      if (want && !has) {
        completeHabitDay(habit, day);
      } else if (!want && has) {
        uncompleteHabitDay(habit, day);
      }
    }

    const productivity_score = Math.min(10, Math.max(1, data.productivity_score));
    const wellbeing_score = Math.min(5, Math.max(1, data.wellbeing_score));
    const mood_score = Math.min(5, Math.max(1, data.mood_score));
    store.productivity[day] = {
      ...(store.productivity[day] ?? {}),
      score: productivity_score,
      wellbeing_score,
      mood_score,
      checklist_habit_ids: [...data.habit_ids],
    };
    await persist(store);
    return { date: day, productivity_score, wellbeing_score, mood_score };
  },
};
