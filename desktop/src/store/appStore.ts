import { create } from 'zustand';
import { api, ApiError } from '@/services/api';
import type {
  ChecklistHabitItem,
  Habit,
  HabitPreset,
  HabitRecurrence,
  HabitWidgetConfig,
  MonthOption,
  ProductivityPeriod,
  ProductivityStats,
  HeatmapStats,
  UpdateHabitWidgetProgressRequest,
  UserProfile,
} from '@/types';
import { showChecklistSavedToast, showErrorToast, showHabitDeletedToast, showLifeBurnToast, showProgressSavedToast, showScoreUpdatedToast } from '@/utils/toast';
import { notifyDesktop } from '@/platform/notify';

interface ChecklistDraftHabit extends ChecklistHabitItem {}

interface AppState {
  user: UserProfile | null;
  habits: Habit[];
  presets: HabitPreset[];
  loading: boolean;
  addModalOpen: boolean;
  checklistOpen: boolean;
  checklistLoading: boolean;
  checklistSaving: boolean;
  checklistHabits: ChecklistDraftHabit[];
  checklistProductivity: number;
  checklistWellbeing: number;
  checklistMood: number;
  statsOpen: boolean;
  rateOpen: boolean;
  statsLoading: boolean;
  statsPeriod: ProductivityPeriod;
  statsMonth: { year: number; month: number };
  statsWeekOffset: number;
  statsMonths: MonthOption[];
  stats: ProductivityStats | null;
  heatmapOpen: boolean;
  heatmapLoading: boolean;
  heatmap: HeatmapStats | null;
  heatmapMonth: { year: number; month: number };
  heatmapMonths: MonthOption[];
  /** Оценка за сегодня — сохраняется при смене периода графика. */
  todayRatedScore: number | null;
  selectedHabitId: string | null;
  boot: () => Promise<void>;
  setAddModalOpen: (open: boolean) => void;
  openChecklist: () => Promise<void>;
  setChecklistOpen: (open: boolean) => void;
  toggleChecklistHabit: (id: string) => void;
  addChecklistHabit: (id: string) => void;
  setChecklistProductivity: (score: number) => void;
  setChecklistWellbeing: (score: number) => void;
  setChecklistMood: (score: number) => void;
  saveChecklist: () => Promise<void>;
  setStatsOpen: (open: boolean) => void;
  setHeatmapOpen: (open: boolean) => void;
  setHeatmapMonth: (year: number, month: number) => void;
  openHeatmap: () => Promise<void>;
  fetchHeatmap: () => Promise<void>;
  setRateOpen: (open: boolean) => void;
  setStatsPeriod: (period: ProductivityPeriod) => void;
  setStatsMonth: (year: number, month: number) => void;
  setStatsWeekOffset: (offset: number) => void;
  openStats: () => Promise<void>;
  fetchStats: () => Promise<void>;
  saveTodayScore: (score: number, options?: { edit?: boolean }) => Promise<void>;
  fetchHabits: () => Promise<void>;
  addHabit: (title: string, totalDays: number, recurrence: HabitRecurrence, widgetConfig?: HabitWidgetConfig) => Promise<void>;
  removeHabit: (id: string) => Promise<void>;
  setSelectedHabitId: (id: string | null) => void;
  loadHabit: (id: string) => Promise<Habit>;
  updateHabitDetails: (id: string, title: string, description: string, widgetConfig?: HabitWidgetConfig) => Promise<void>;
  updateHabitWidgetToday: (id: string, data: UpdateHabitWidgetProgressRequest) => Promise<void>;
  restartHabit: (id: string) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  habits: [],
  presets: [],
  loading: true,
  addModalOpen: false,
  checklistOpen: false,
  checklistLoading: false,
  checklistSaving: false,
  checklistHabits: [],
  checklistProductivity: 0,
  checklistWellbeing: 0,
  checklistMood: 0,
  statsOpen: false,
  rateOpen: false,
  statsLoading: false,
  statsPeriod: 'month',
  statsMonth: { year: new Date().getFullYear(), month: new Date().getMonth() + 1 },
  statsWeekOffset: 0,
  statsMonths: [],
  stats: null,
  heatmapOpen: false,
  heatmapLoading: false,
  heatmap: null,
  heatmapMonth: { year: new Date().getFullYear(), month: new Date().getMonth() + 1 },
  heatmapMonths: [],
  todayRatedScore: null,
  selectedHabitId: null,

  setAddModalOpen: (open) => set({ addModalOpen: open }),
  setChecklistOpen: (open) => set({ checklistOpen: open }),

  openChecklist: async () => {
    set({ checklistOpen: true, checklistLoading: true });
    try {
      const data = await api.getChecklistToday();
      set({
        checklistHabits: data.habits,
        checklistProductivity: data.productivity_score ?? 0,
        checklistWellbeing: data.wellbeing_score ?? 0,
        checklistMood: data.mood_score ?? 0,
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Не удалось загрузить чек-лист';
      showErrorToast(msg);
      set({ checklistOpen: false });
    } finally {
      set({ checklistLoading: false });
    }
  },

  toggleChecklistHabit: (id) => {
    set({
      checklistHabits: get().checklistHabits.map((h) =>
        h.id === id ? { ...h, completed_today: !h.completed_today } : h,
      ),
    });
  },

  addChecklistHabit: (id) => {
    const habit = get().habits.find((h) => h.id === id);
    if (!habit || habit.failed) return;
    if (get().checklistHabits.some((h) => h.id === id)) return;
    set({
      checklistHabits: [
        ...get().checklistHabits,
        {
          id: habit.id,
          title: habit.title,
          completed_today: habit.completed_today,
          due_today: habit.due_today,
        },
      ],
    });
  },

  setChecklistProductivity: (score) => set({ checklistProductivity: score }),
  setChecklistWellbeing: (score) => set({ checklistWellbeing: score }),
  setChecklistMood: (score) => set({ checklistMood: score }),

  saveChecklist: async () => {
    const {
      checklistHabits,
      checklistProductivity,
      checklistWellbeing,
      checklistMood,
    } = get();
    if (checklistProductivity < 1 || checklistWellbeing < 1 || checklistMood < 1) return;

    set({ checklistSaving: true });
    try {
      await api.saveChecklistToday({
        habit_ids: checklistHabits.map((h) => h.id),
        completed_habit_ids: checklistHabits.filter((h) => h.completed_today).map((h) => h.id),
        productivity_score: checklistProductivity,
        wellbeing_score: checklistWellbeing,
        mood_score: checklistMood,
      });
      set({
        checklistOpen: false,
        todayRatedScore: checklistProductivity,
      });
      showChecklistSavedToast();
      await get().fetchHabits();
      await get().fetchStats();
      if (get().heatmapOpen) {
        await get().fetchHeatmap();
      }
      try {
        const alerts = await api.getLifeAlerts();
        for (const alert of alerts) {
          showLifeBurnToast(alert.message);
        }
        if (alerts.length > 0) {
          await api.dismissLifeAlerts(alerts.map((a) => a.id));
        }
      } catch {
        // optional
      }
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Не удалось сохранить чек-лист';
      showErrorToast(msg);
    } finally {
      set({ checklistSaving: false });
    }
  },

  setSelectedHabitId: (id) => set({ selectedHabitId: id }),
  setStatsOpen: (open) => set({ statsOpen: open, rateOpen: false }),
  setHeatmapOpen: (open) => set({ heatmapOpen: open }),
  setHeatmapMonth: (year, month) => set({ heatmapMonth: { year, month } }),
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
          : 'Не удалось открыть статистику';
      showErrorToast(msg);
    }
  },

  openHeatmap: async () => {
    set({ heatmapOpen: true });
    try {
      const { months } = await api.getProductivityMonths();
      const current = months[0];
      set({
        heatmapMonths: months,
        heatmapMonth: current
          ? { year: current.year, month: current.month }
          : get().heatmapMonth,
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Не удалось открыть календарь';
      showErrorToast(msg);
    }
  },

  fetchHeatmap: async () => {
    const { heatmapMonth } = get();
    set({ heatmapLoading: true });
    try {
      const heatmap = await api.getHeatmap(heatmapMonth.year, heatmapMonth.month);
      set({ heatmap });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Не удалось загрузить календарь';
      showErrorToast(msg);
      set({ heatmapOpen: false });
    } finally {
      set({ heatmapLoading: false });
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

  updateHabitDetails: async (id, title, description, widgetConfig) => {
    const habit = await api.updateHabit(id, { title, description, widget_config: widgetConfig });
    set({
      habits: get().habits.map((h) => (h.id === id ? habit : h)),
    });
  },

  updateHabitWidgetToday: async (id, data) => {
    const habit = get().habits.find((h) => h.id === id);
    if (habit && habit.failed) return;
    const updated = await api.updateHabitWidgetToday(id, data);
    set({
      habits: get().habits.map((h) => (h.id === id ? updated : h)),
    });
  },

  restartHabit: async (id) => {
    const habit = await api.restartHabit(id);
    set({
      habits: get().habits.map((h) => (h.id === id ? habit : h)),
    });
  },

  boot: async () => {
    set({ loading: true });
    try {
      await api.syncUser({
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      const [habits, presets] = await Promise.all([api.listHabits(), api.getPresets()]);
      const refreshedUser = await api.getMe();
      set({ user: refreshedUser, habits, presets });
      try {
        const alerts = await api.getLifeAlerts();
        for (const alert of alerts) {
          showLifeBurnToast(alert.message);
          void notifyDesktop('Lumora', alert.message);
        }
        if (alerts.length > 0) {
          await api.dismissLifeAlerts(alerts.map((a) => a.id));
        }
      } catch {
        // alerts optional
      }
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Не удалось загрузить данные';
      showErrorToast(msg);
      set({ habits: [], presets: [] });
    } finally {
      set({ loading: false });
    }
  },

  fetchHabits: async () => {
    const [habits, user] = await Promise.all([api.listHabits(), api.getMe()]);
    set({ habits, user });
  },

  addHabit: async (title, totalDays, recurrence, widgetConfig) => {
    const habit = await api.createHabit({
      title,
      total_days: totalDays,
      recurrence,
      widget_config: widgetConfig ?? { kind: 'none' },
    });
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
