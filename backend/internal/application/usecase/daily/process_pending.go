package daily

import (
	"v2/internal/application/port"
	"v2/internal/domain/repository"
	pkger "v2/internal/pkg/errors"
	pkglog "v2/internal/pkg/log"
)

// ProcessPendingCheckinsUseCase обрабатывает просроченные чек-ины и считает их как "no".
type ProcessPendingCheckinsUseCase struct {
	habits       repository.HabitRepository
	notifier     port.Notifier
	timeProvider port.TimeProvider
}

func NewProcessPendingCheckinsUseCase(h repository.HabitRepository, n port.Notifier, tp port.TimeProvider) *ProcessPendingCheckinsUseCase {
	return &ProcessPendingCheckinsUseCase{habits: h, notifier: n, timeProvider: tp}
}

func (uc *ProcessPendingCheckinsUseCase) Execute() error {
	now := uc.timeProvider.NowUTC()
	pendings, err := uc.habits.ListPendingCheckinsDue(now)
	if err != nil {
		pkglog.L.Errorf("failed to list pending checkins due: %v", err)
		return pkger.NewRepository("list pending failed: %v", err)
	}
	for _, p := range pendings {
		h, err := uc.habits.GetByID(p.HabitID)
		if err != nil {
			pkglog.L.Errorf("failed to get habit %s for pending processing: %v", p.HabitID, err)
			continue
		}
		burned := h.BurnLife(now)
		if burned {
			if err := uc.habits.Update(h); err != nil {
				pkglog.L.Errorf("failed to update habit %s after burn: %v", p.HabitID, err)
				continue
			}
			note := "У вас сгорела жизнь у привычки " + h.Title() + "."
			if err := uc.notifier.SendMorning(p.UserID, note); err != nil {
				pkglog.L.Warnf("failed to notify user %d about burned life: %v", p.UserID, err)
			}
		}
		if err := uc.habits.DeletePendingCheckinByID(p.ID); err != nil {
			pkglog.L.Errorf("failed to delete pending checkin %d: %v", p.ID, err)
		}
	}
	return nil
}
