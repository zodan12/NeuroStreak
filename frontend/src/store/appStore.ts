import { create } from 'zustand';
import { api } from '@/api/client';
import type { Habit, UserProfile } from '@/types';

interface AppState {
  user: UserProfile | null;
  habits: Habit[];
  presets: string[];
  loading: boolean;
  addModalOpen: boolean;
  boot: () => Promise<void>;
  setAddModalOpen: (open: boolean) => void;
  fetchHabits: () => Promise<void>;
  addHabit: (title: string) => Promise<void>;
  removeHabit: (id: string) => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  habits: [],
  presets: [],
  loading: true,
  addModalOpen: false,

  setAddModalOpen: (open) => set({ addModalOpen: open }),

  boot: async () => {
    set({ loading: true });
    try {
      const user = await api.syncUser({
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      const [habits, presets] = await Promise.all([api.listHabits(), api.getPresets()]);
      set({ user, habits, presets });
    } finally {
      set({ loading: false });
    }
  },

  fetchHabits: async () => {
    const habits = await api.listHabits();
    set({ habits });
  },

  addHabit: async (title) => {
    const habit = await api.createHabit({ title });
    set({ habits: [...get().habits, habit] });
  },

  removeHabit: async (id) => {
    await api.deleteHabit(id);
    set({ habits: get().habits.filter((h) => h.id !== id) });
  },
}));
