import { useCallback, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { ApiError } from '@/api/client';
import { AddHabitModal } from '@/components/AddHabitModal';
import { BottomNav } from '@/components/BottomNav';
import { HabitDetailModal } from '@/components/HabitDetailModal';
import { StatisticsModal } from '@/components/StatisticsModal';
import { HabitCard } from '@/components/HabitCard';
import { Header } from '@/components/Header';
import { ThemeBackground } from '@/components/ThemeBackground';
import { useTelegram } from '@/hooks/useTelegram';
import { useAppStore } from '@/store/appStore';
import { showDuplicateHabitToast, showErrorToast } from '@/utils/toast';

export default function App() {
  const { displayName, initials, photoUrl } = useTelegram();
  const {
    habits,
    presets,
    loading,
    addModalOpen,
    statsOpen,
    rateOpen,
    statsLoading,
    statsPeriod,
    statsMonth,
    statsWeekOffset,
    statsMonths,
    stats,
    todayRatedScore,
    boot,
    setAddModalOpen,
    addHabit,
    openStats,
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
    removeHabit,
  } = useAppStore();

  useEffect(() => {
    void boot();
  }, [boot]);

  const handleAdd = useCallback(
    async (title: string, totalDays: number) => {
      try {
        await addHabit(title, totalDays);
        window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
      } catch (err) {
        if (err instanceof ApiError && err.isHabitDuplicate) {
          showDuplicateHabitToast();
          return;
        }
        if (err instanceof ApiError) {
          showErrorToast(err.message);
        } else {
          showErrorToast('Не удалось добавить привычку. Запустите backend на :8080.');
        }
      }
    },
    [addHabit],
  );

  const userPhoto = photoUrl || useAppStore.getState().user?.photo_url || '';

  return (
    <>
      <ThemeBackground />
      <div className="app">
        <Header displayName={displayName} initials={initials} photoUrl={userPhoto} />

        <main className="app__main">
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
                appearIndex={idx}
              />
            ))
          )}
        </main>

        <BottomNav onAdd={() => setAddModalOpen(true)} onStats={() => void openStats()} />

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
          onSaveScore={(score, edit) => saveTodayScore(score, { edit })}
        />

        <HabitDetailModal
          habitId={selectedHabitId}
          onClose={() => setSelectedHabitId(null)}
          onLoad={loadHabit}
          onSave={updateHabitDetails}
          onDelete={async (id) => {
            await removeHabit(id);
          }}
        />

        <AddHabitModal
          open={addModalOpen}
          presets={presets}
          existingTitles={habits.map((h) => h.title)}
          onClose={() => setAddModalOpen(false)}
          onAdd={handleAdd}
        />
      </div>

      <Toaster containerStyle={{ top: 'calc(12px + env(safe-area-inset-top))' }} />
    </>
  );
}
