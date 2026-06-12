package miniapp

import (
	"time"

	"v2/internal/domain/entity"
	"v2/internal/domain/repository"
	pkger "v2/internal/pkg/errors"
)

func completeHabitForDay(
	habits repository.HabitRepository,
	h *entity.Habit,
	today time.Time,
	loc *time.Location,
	now time.Time,
) error {
	if h.IsCompletedOnCalendarDay(today, loc) {
		return nil
	}
	if !h.IsDueOnCalendarDay(today, loc) {
		return pkger.NewValidation("habit %q is not due today", h.Title())
	}
	h.MarkCompleted(now)
	if err := habits.Update(h); err != nil {
		return err
	}
	if err := habits.AppendHistory(h.ID(), now); err != nil {
		return err
	}
	return nil
}
