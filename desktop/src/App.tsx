import { useCallback, useEffect, useMemo, useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { api, ApiError } from '@/services/api';
import { ChecklistModal } from '@/components/ChecklistModal';
import { AddHabitModal } from '@/components/AddHabitModal';
import { BottomNav } from '@/components/BottomNav';
import { HabitCalendarModal } from '@/components/HabitCalendarModal';
import { HabitDetailModal } from '@/components/HabitDetailModal';
import { HabitWidgetSettingsModal } from '@/components/HabitWidgetSettingsModal';
import { HeatmapModal } from '@/components/HeatmapModal';
import { StatisticsModal } from '@/components/StatisticsModal';
import { HabitCard } from '@/components/HabitCard';
import { Header } from '@/components/Header';
import { HeroPhotoCard } from '@/components/HeroPhotoCard';
import { PersonalityProgress } from '@/components/PersonalityProgress';
import { ThemeBackground } from '@/components/ThemeBackground';
import { useLocalUser } from '@/hooks/useLocalUser';
import { useAppStore } from '@/store/appStore';
import type { Habit, HabitCalendarStats, HabitRecurrence, HabitWidgetConfig, MonthOption } from '@/types';
import { showDuplicateHabitToast, showErrorToast } from '@/utils/toast';

export default function App() {
  const { displayName, initials, photoUrl } = useLocalUser();
  const [widgetSettingsHabit, setWidgetSettingsHabit] = useState<Habit | null>(null);
  const [widgetSettingsOpenToTimer, setWidgetSettingsOpenToTimer] = useState(false);
  const [widgetSettingsOpenInSession, setWidgetSettingsOpenInSession] = useState(false);
  const [flexibleSessionHabit, setFlexibleSessionHabit] = useState<Habit | null>(null);
  const [widgetSettingsSaving, setWidgetSettingsSaving] = useState(false);
  const [habitCalendarHabit, setHabitCalendarHabit] = useState<Habit | null>(null);
  const [habitCalendarLoading, setHabitCalendarLoading] = useState(false);
  const [habitCalendarData, setHabitCalendarData] = useState<HabitCalendarStats | null>(null);
  const [habitCalendarMonth, setHabitCalendarMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  });
  const [habitCalendarMonths, setHabitCalendarMonths] = useState<MonthOption[]>([]);
  const {
    user,
    habits,
    presets,
    loading,
    addModalOpen,
    checklistOpen,
    checklistLoading,
    checklistSaving,
    checklistHabits,
    checklistProductivity,
    checklistWellbeing,
    checklistMood,
    statsOpen,
    rateOpen,
    heatmapOpen,
    heatmapLoading,
    heatmap,
    heatmapMonth,
    heatmapMonths,
    statsLoading,
    statsPeriod,
    statsMonth,
    statsWeekOffset,
    statsMonths,
    stats,
    todayRatedScore,
    boot,
    setAddModalOpen,
    openChecklist,
    setChecklistOpen,
    toggleChecklistHabit,
    addChecklistHabit,
    setChecklistProductivity,
    setChecklistWellbeing,
    setChecklistMood,
    saveChecklist,
    addHabit,
    openStats,
    openHeatmap,
    setHeatmapOpen,
    setHeatmapMonth,
    fetchHeatmap,
    setStatsOpen,
    setRateOpen,
    setStatsPeriod,
    setStatsMonth,
    setStatsWeekOffset,
    fetchStats,
    saveTodayScore,
    selectedHabitId,
    setSelectedHabitId,
    loadHabit,
    updateHabitDetails,
    updateHabitWidgetToday,
    removeHabit,
    restartHabit,
  } = useAppStore();

  const checklistAvailableHabits = useMemo(
    () =>
      habits
        .filter((h) => !h.failed && !checklistHabits.some((c) => c.id === h.id))
        .map((h) => ({
          id: h.id,
          title: h.title,
          completed_today: h.completed_today,
          due_today: h.due_today,
        })),
    [habits, checklistHabits],
  );

  useEffect(() => {
    void boot();
  }, [boot]);

  const handleAdd = useCallback(
    async (title: string, totalDays: number, recurrence: HabitRecurrence, widgetConfig?: HabitWidgetConfig) => {
      try {
        await addHabit(title, totalDays, recurrence, widgetConfig);
      } catch (err) {
        if (err instanceof ApiError && err.isHabitDuplicate) {
          showDuplicateHabitToast();
          return;
        }
        if (err instanceof ApiError) {
          showErrorToast(err.message);
        } else {
          showErrorToast('Не удалось добавить привычку');
        }
      }
    },
    [addHabit],
  );

  const userPhoto = photoUrl || useAppStore.getState().user?.photo_url || '';

  const openHabitCalendar = useCallback(async (habit: Habit) => {
    setHabitCalendarHabit(habit);
    setHabitCalendarData(null);
    try {
      const { months } = await api.getProductivityMonths();
      const current = months[0];
      setHabitCalendarMonths(months);
      setHabitCalendarMonth(
        current
          ? { year: current.year, month: current.month }
          : { year: new Date().getFullYear(), month: new Date().getMonth() + 1 },
      );
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Не удалось открыть календарь привычки';
      showErrorToast(msg);
      setHabitCalendarHabit(null);
    }
  }, []);

  const fetchHabitCalendar = useCallback(async () => {
    if (!habitCalendarHabit) return;
    setHabitCalendarLoading(true);
    try {
      const data = await api.getHabitCalendar(
        habitCalendarHabit.id,
        habitCalendarMonth.year,
        habitCalendarMonth.month,
      );
      setHabitCalendarData(data);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Не удалось загрузить календарь привычки';
      showErrorToast(msg);
      setHabitCalendarHabit(null);
    } finally {
      setHabitCalendarLoading(false);
    }
  }, [habitCalendarHabit, habitCalendarMonth]);

  const handleSaveWidgetSettings = useCallback(async (config: HabitWidgetConfig) => {
    if (!widgetSettingsHabit || widgetSettingsHabit.failed) return;
    setWidgetSettingsSaving(true);
    try {
      await updateHabitDetails(
        widgetSettingsHabit.id,
        widgetSettingsHabit.title,
        widgetSettingsHabit.description,
        config,
      );
      if (config.kind === 'timer' && (widgetSettingsOpenToTimer || widgetSettingsOpenInSession)) {
        await updateHabitWidgetToday(widgetSettingsHabit.id, { action: 'start' });
      }
    } finally {
      setWidgetSettingsSaving(false);
    }
  }, [updateHabitDetails, updateHabitWidgetToday, widgetSettingsHabit, widgetSettingsOpenInSession, widgetSettingsOpenToTimer]);

  const handleStartFlexibleSession = useCallback(async (sessionSeconds: number) => {
    if (!flexibleSessionHabit || flexibleSessionHabit.failed) return;
    setWidgetSettingsSaving(true);
    try {
      await updateHabitWidgetToday(flexibleSessionHabit.id, {
        action: 'start',
        session_target: sessionSeconds,
      });
    } finally {
      setWidgetSettingsSaving(false);
    }
  }, [flexibleSessionHabit, updateHabitWidgetToday]);

  const widgetModalHabitRef = flexibleSessionHabit ?? widgetSettingsHabit;
  const widgetModalHabit = widgetModalHabitRef
    ? habits.find((h) => h.id === widgetModalHabitRef.id) ?? widgetModalHabitRef
    : null;
  const widgetModalOpen = widgetModalHabit != null;
  const widgetModalMode = flexibleSessionHabit ? 'flexible_session' as const : 'settings' as const;

  const handleCloseWidgetModal = useCallback(() => {
    setWidgetSettingsHabit(null);
    setWidgetSettingsOpenToTimer(false);
    setWidgetSettingsOpenInSession(false);
    setFlexibleSessionHabit(null);
  }, []);

  const handleOpenTimerSettings = useCallback((habit: Habit) => {
    if (habit.failed) return;
    setFlexibleSessionHabit(null);
    setWidgetSettingsOpenInSession(false);
    setWidgetSettingsOpenToTimer(true);
    setWidgetSettingsHabit(habit);
  }, []);

  const handleOpenTimerSession = useCallback((habit: Habit) => {
    if (habit.failed) return;
    setWidgetSettingsOpenInSession(true);
    setWidgetSettingsOpenToTimer(true);
    if (habit.widget_config.kind === 'counter_timer' && habit.widget_config.timer_mode === 'flexible') {
      setFlexibleSessionHabit(habit);
      setWidgetSettingsHabit(null);
      return;
    }
    setFlexibleSessionHabit(null);
    setWidgetSettingsHabit(habit);
  }, []);

  const handleStopTimer = useCallback(async () => {
    if (!widgetModalHabitRef || widgetModalHabitRef.failed) return;
    await updateHabitWidgetToday(widgetModalHabitRef.id, { action: 'stop' });
  }, [updateHabitWidgetToday, widgetModalHabitRef]);

  const handleResumeTimer = useCallback(async (remainingSeconds: number) => {
    if (!widgetModalHabitRef || widgetModalHabitRef.failed) return;
    const cfg = widgetModalHabitRef.widget_config;
    if (cfg.kind === 'counter_timer') {
      if (remainingSeconds <= 0) return;
      await updateHabitWidgetToday(widgetModalHabitRef.id, {
        action: 'start',
        session_target: remainingSeconds,
      });
      return;
    }
    await updateHabitWidgetToday(widgetModalHabitRef.id, { action: 'start' });
  }, [updateHabitWidgetToday, widgetModalHabitRef]);

  const handleCancelTimer = useCallback(async () => {
    if (!widgetModalHabitRef || widgetModalHabitRef.failed) return;
    await updateHabitWidgetToday(widgetModalHabitRef.id, { action: 'cancel' });
  }, [updateHabitWidgetToday, widgetModalHabitRef]);

  const handleTimerSync = useCallback(async () => {
    if (!widgetModalHabitRef || widgetModalHabitRef.failed) return;
    await updateHabitWidgetToday(widgetModalHabitRef.id, { action: 'sync' });
  }, [updateHabitWidgetToday, widgetModalHabitRef]);

  return (
    <>
      <ThemeBackground />
      <div className="app">
        <Header
          displayName={displayName}
          initials={initials}
          photoUrl={userPhoto}
          freezeDays={user?.freeze_days ?? 0}
        />

        <main className="app__main">
          <HeroPhotoCard />

          <PersonalityProgress habits={habits} />

          {loading ? (
            <p className="app__loading">Загрузка…</p>
          ) : habits.length === 0 ? (
            <div className="app__empty-panel glass-surface">
              <span className="glass-edge" aria-hidden />
              <p className="app__empty">
                Пока нет привычек.
                <br />
                Нажми «+», чтобы добавить первую.
              </p>
            </div>
          ) : (
            habits.map((habit, idx) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                onOpen={setSelectedHabitId}
                onOpenCalendar={(h) => void openHabitCalendar(h)}
                onWidgetAction={updateHabitWidgetToday}
                onOpenFlexibleTimer={(h) => {
                  if (h.lives > 0) {
                    setWidgetSettingsOpenInSession(false);
                    setFlexibleSessionHabit(h);
                  }
                }}
                onOpenTimerSettings={handleOpenTimerSettings}
                onOpenTimerSession={handleOpenTimerSession}
                appearIndex={idx}
              />
            ))
          )}
        </main>

        <HeatmapModal
          open={heatmapOpen}
          loading={heatmapLoading}
          data={heatmap}
          months={heatmapMonths}
          selectedYear={heatmapMonth.year}
          selectedMonth={heatmapMonth.month}
          onClose={() => setHeatmapOpen(false)}
          onMonthChange={setHeatmapMonth}
          onRefresh={fetchHeatmap}
        />

        <HabitCalendarModal
          open={habitCalendarHabit != null}
          loading={habitCalendarLoading}
          data={habitCalendarData}
          months={habitCalendarMonths}
          selectedYear={habitCalendarMonth.year}
          selectedMonth={habitCalendarMonth.month}
          onClose={() => {
            setHabitCalendarHabit(null);
            setHabitCalendarData(null);
          }}
          onMonthChange={(year, month) => setHabitCalendarMonth({ year, month })}
          onRefresh={fetchHabitCalendar}
        />

        <StatisticsModal
          open={statsOpen}
          loading={statsLoading}
          period={statsPeriod}
          months={statsMonths}
          selectedYear={statsMonth.year}
          selectedMonth={statsMonth.month}
          weekOffset={statsWeekOffset}
          stats={stats}
          todayRatedScore={todayRatedScore}
          rateOpen={rateOpen}
          onClose={() => setStatsOpen(false)}
          onPeriodChange={(p) => {
            setStatsPeriod(p);
          }}
          onMonthChange={(y, m) => setStatsMonth(y, m)}
          onWeekOffsetChange={(offset) => setStatsWeekOffset(offset)}
          onRefresh={() => void fetchStats()}
          onOpenRate={() => setRateOpen(true)}
          onCloseRate={() => setRateOpen(false)}
          onSaveScore={(score, options) => saveTodayScore(score, options)}
        />

        <HabitDetailModal
          habitId={selectedHabitId}
          onClose={() => setSelectedHabitId(null)}
          onLoad={loadHabit}
          onSave={updateHabitDetails}
          onRestart={restartHabit}
          onOpenWidgetSettings={(habit) => {
            if (habit.lives > 0) {
              setFlexibleSessionHabit(null);
              setWidgetSettingsOpenToTimer(false);
              setWidgetSettingsOpenInSession(false);
              setWidgetSettingsHabit(habit);
            }
          }}
          onDelete={async (id) => {
            await removeHabit(id);
          }}
        />

        <HabitWidgetSettingsModal
          open={widgetModalOpen}
          habit={widgetModalHabit}
          saving={widgetSettingsSaving}
          mode={widgetModalMode}
          openToTimer={widgetSettingsOpenToTimer}
          openInSessionView={widgetSettingsOpenInSession}
          onClose={handleCloseWidgetModal}
          onSave={handleSaveWidgetSettings}
          onStartSession={handleStartFlexibleSession}
          onStopTimer={handleStopTimer}
          onCancelTimer={handleCancelTimer}
          onResumeTimer={handleResumeTimer}
          onTimerSync={handleTimerSync}
        />

        <AddHabitModal
          open={addModalOpen}
          presets={presets}
          existingTitles={habits.map((h) => h.title)}
          onClose={() => setAddModalOpen(false)}
          onAdd={handleAdd}
        />

        <ChecklistModal
          open={checklistOpen}
          loading={checklistLoading}
          saving={checklistSaving}
          habits={checklistHabits}
          availableHabits={checklistAvailableHabits}
          productivityScore={checklistProductivity}
          wellbeingScore={checklistWellbeing}
          moodScore={checklistMood}
          onClose={() => setChecklistOpen(false)}
          onToggleHabit={toggleChecklistHabit}
          onAddHabit={addChecklistHabit}
          onProductivityChange={setChecklistProductivity}
          onWellbeingChange={setChecklistWellbeing}
          onMoodChange={setChecklistMood}
          onSubmit={() => void saveChecklist()}
        />
      </div>

      <BottomNav
        onChecklist={() => void openChecklist()}
        onAdd={() => setAddModalOpen(true)}
        onCalendar={() => void openHeatmap()}
        onStats={() => void openStats()}
      />

      <Toaster containerStyle={{ top: 'calc(12px + env(safe-area-inset-top))' }} />
    </>
  );
}
