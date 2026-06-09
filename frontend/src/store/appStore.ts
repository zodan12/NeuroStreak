import { create } from 'zustand';
import { api, ApiError } from '@/api/client';
import type { Habit, MonthOption, ProductivityPeriod, ProductivityStats, UserProfile } from '@/types';
import { showErrorToast, showHabitDeletedToast, showProgressSavedToast, showScoreUpdatedToast } from '@/utils/toast';

interface AppState {
  user: UserProfile | null;
  habits: Habit[];
  presets: string[];
  loading: boolean;
  addModalOpen: boolean;
  statsOpen: boolean;
  rateOpen: boolean;
  statsLoading: boolean;
  statsPeriod: ProductivityPeriod;
  statsMonth: { year: number; month: number };
  statsWeekOffset: number;
  statsMonths: MonthOption[];
  stats: ProductivityStats | null;
  /** Оценка за сегодня — сохраняется при смене периода графика. */
  todayRatedScore: number | null;
  selectedHabitId: string | null;
  boot: () => Promise<void>;
  setAddModalOpen: (open: boolean) => void;
  setStatsOpen: (open: boolean) => void;
  setRateOpen: (open: boolean) => void;
  setStatsPeriod: (period: ProductivityPeriod) => void;
  setStatsMonth: (year: number, month: number) => void;
  setStatsWeekOffset: (offset: number) => void;
  openStats: () => Promise<void>;
  fetchStats: () => Promise<void>;
  saveTodayScore: (score: number, options?: { edit?: boolean }) => Promise<void>;
  fetchHabits: () => Promise<void>;
  addHabit: (title: string, totalDays: number) => Promise<void>;
  removeHabit: (id: string) => Promise<void>;
  setSelectedHabitId: (id: string | null) => void;
  loadHabit: (id: string) => Promise<Habit>;
  updateHabitDetails: (id: string, title: string, description: string) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  habits: [],
  presets: [],
  loading: true,
  addModalOpen: false,
  statsOpen: false,
  rateOpen: false,
  statsLoading: false,
  statsPeriod: 'month',
  statsMonth: { year: new Date().getFullYear(), month: new Date().getMonth() + 1 },
  statsWeekOffset: 0,
  statsMonths: [],
  stats: null,
  todayRatedScore: null,
  selectedHabitId: null,

  setAddModalOpen: (open) => set({ addModalOpen: open }),
  setSelectedHabitId: (id) => set({ selectedHabitId: id }),
  setStatsOpen: (open) => set({ statsOpen: open, rateOpen: false }),
  setRateOpen: (open) => set({ rateOpen: open }),
  setStatsPeriod: (period) => set({ statsPeriod: period, statsWeekOffset: 0 }),
  setStatsMonth: (year, month) => set({ statsMonth: { year, month } }),
  setStatsWeekOffset: (offset) => set({ statsWeekOffset: Math.max(0, Math.min(12, offset)) }),

  openStats: async () => {
    set({ statsOpen: true, statsWeekOffset: 0 });
    try {
      const { months } = await api.getProductivityMonths();
      const current = months[0];
      set({
        statsMonths: months,
        statsMonth: current
          ? { year: current.year, month: current.month }
          : get().statsMonth,
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Не удалось открыть статистику. Запустите backend (порт 8080).';
      showErrorToast(msg);
    }
  },

  fetchStats: async () => {
    const { statsPeriod, statsMonth, statsWeekOffset } = get();
    set({ statsLoading: true });
    try {
      const stats = await api.getProductivityStats(
        statsPeriod,
        statsPeriod === 'month' ? statsMonth.year : undefined,
        statsPeriod === 'month' ? statsMonth.month : undefined,
        statsPeriod === 'week' ? statsWeekOffset : undefined,
      );
      const todayRatedScore =
        stats.today_score != null ? stats.today_score : get().todayRatedScore;
      set({ stats, todayRatedScore });
    } finally {
      set({ statsLoading: false });
    }
  },

  saveTodayScore: async (score, options) => {
    await api.saveTodayProductivity({ score });
    set({ rateOpen: false, todayRatedScore: score });
    if (options?.edit) {
      showScoreUpdatedToast();
    } else {
      showProgressSavedToast();
    }
    await get().fetchStats();
  },

  loadHabit: (id) => api.getHabit(id),

  updateHabitDetails: async (id, title, description) => {
    const habit = await api.updateHabit(id, { title, description });
    set({
      habits: get().habits.map((h) => (h.id === id ? habit : h)),
    });
  },

  boot: async () => {
    set({ loading: true });
    try {
      const user = await api.syncUser({
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      const [habits, presets] = await Promise.all([api.listHabits(), api.getPresets()]);
      set({ user, habits, presets });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Нет связи с сервером. Запустите backend: go run . (порт 8080)';
      showErrorToast(msg);
      set({ habits: [], presets: [] });
    } finally {
      set({ loading: false });
    }
  },

  fetchHabits: async () => {
    const habits = await api.listHabits();
    set({ habits });
  },

  addHabit: async (title, totalDays) => {
    const habit = await api.createHabit({ title, total_days: totalDays });
    set({ habits: [...get().habits, habit] });
  },

  removeHabit: async (id) => {
    await api.deleteHabit(id);
    set({
      habits: get().habits.filter((h) => h.id !== id),
      selectedHabitId: get().selectedHabitId === id ? null : get().selectedHabitId,
    });
    showHabitDeletedToast();
  },
}));
