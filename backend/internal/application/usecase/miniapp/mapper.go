package miniapp

import (
	"time"

	"v2/internal/application/dto"
	"v2/internal/domain/entity"
	"v2/internal/domain/valueobject"
)

const (
	defaultHabitTotalDays = 66
	minHabitTotalDays     = 1
	maxHabitTotalDays     = 365
)

func habitToResponse(h *entity.Habit, now time.Time, loc *time.Location) dto.HabitResponse {
	h.RestoreLives(now)
	days := h.DaysPassed(loc)
	if h.Lives().Count <= 0 {
		days = 0
	}
	totalDays := h.TotalDays()
	if totalDays <= 0 {
		totalDays = defaultHabitTotalDays
	}
	progress := valueobject.NewProgress(days, totalDays)
	rec := h.Recurrence().Normalized()
	widgetCfg := h.WidgetConfig().Normalized()
	lives := h.Lives()
	today := dateOnlyLocal(now.In(loc))
	dueToday := h.IsDueOnCalendarDay(today, loc)
	completedToday := h.IsCompletedOnCalendarDay(today, loc)
	d, hh, mm, restoreActive := lives.CountdownToRestore(now)
	var restoreAt string
	if t := lives.NextRestoreAt(now); t != nil {
		restoreAt = t.UTC().Format(time.RFC3339)
	}
	return dto.HabitResponse{
		ID:              string(h.ID()),
		Title:           h.Title(),
		Description:     h.Description(),
		Lives:           lives.Count,
		DaysPassed:      days,
		TotalDays:       totalDays,
		Percent:         progress.Percent(),
		Archived:        h.IsArchived(),
		Recurrence:      dto.RecurrenceToDTO(rec),
		RecurrenceLabel: rec.LabelRu(),
		DueToday:        dueToday,
		CompletedToday:  completedToday,
		WidgetConfig:    dto.WidgetConfigToDTO(widgetCfg),
		LifeRestore: dto.LifeRestoreInfo{
			Active:    restoreActive,
			RestoreAt: restoreAt,
			Days:      d,
			Hours:     hh,
			Minutes:   mm,
		},
	}
}

func userToResponse(u *entity.User) dto.UserResponse {
	return dto.UserResponse{
		ID:         u.ID(),
		TelegramID: u.TelegramID(),
		FirstName:  u.FirstName(),
		LastName:   u.LastName(),
		Username:   u.Username(),
		PhotoURL:   u.PhotoURL(),
		Timezone:   u.Timezone(),
	}
}
