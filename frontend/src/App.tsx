import { useCallback, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { ApiError } from '@/api/client';
import { AddHabitModal } from '@/components/AddHabitModal';
import { Alien } from '@/components/Alien';
import { BottomNav } from '@/components/BottomNav';
import { HabitDetailModal } from '@/components/HabitDetailModal';
import { StatisticsModal } from '@/components/StatisticsModal';
import { HabitCard } from '@/components/HabitCard';
import { Header } from '@/components/Header';
import { Starfield } from '@/components/Starfield';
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
    statsMonths,
    stats,
    boot,
    setAddModalOpen,
    addHabit,
    openStats,
    setStatsOpen,
    setRateOpen,
    setStatsPeriod,
    setStatsMonth,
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
    async (title: string) => {
      try {
        await addHabit(title);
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
      <Starfield />
      <div className="app">
        <Header displayName={displayName} initials={initials} photoUrl={userPhoto} />

        <main className="app__main">
          <Alien />
          {loading ? (
            <p className="app__loading">Загрузка…</p>
          ) : habits.length === 0 ? (
            <p className="app__empty">
              Пока нет привычек.
              <br />
              Нажми «+», чтобы добавить первую.
            </p>
          ) : (
            habits.map((habit) => (
              <HabitCard key={habit.id} habit={habit} onOpen={setSelectedHabitId} />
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
          stats={stats}
          rateOpen={rateOpen}
          onClose={() => setStatsOpen(false)}
          onPeriodChange={(p) => {
            setStatsPeriod(p);
          }}
          onMonthChange={(y, m) => setStatsMonth(y, m)}
          onRefresh={() => void fetchStats()}
          onOpenRate={() => setRateOpen(true)}
          onCloseRate={() => setRateOpen(false)}
          onSaveScore={saveTodayScore}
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
      <style>{`
        .dup-toast {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 18px;
          border-radius: 14px;
          background: #1a1a1a;
          border: 1px solid #333;
          color: #fff;
          font-size: 14px;
          font-weight: 500;
          box-shadow: 0 8px 32px rgba(0,0,0,0.5);
          opacity: 0;
          transform: translateY(-8px);
          transition: all 0.25s ease;
        }
        .dup-toast--visible {
          opacity: 1;
          transform: translateY(0);
        }
        .dup-toast__icon {
          color: #ffb800;
          flex-shrink: 0;
        }
      `}</style>
    </>
  );
}
