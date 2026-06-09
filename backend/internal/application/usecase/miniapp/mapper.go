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

func habitToResponse(h *entity.Habit, now time.Time) dto.HabitResponse {
	h.RestoreLives(now)
	days := h.DaysPassed(now)
	if h.Lives().Count <= 0 {
		days = 0
	}
	totalDays := h.TotalDays()
	if totalDays <= 0 {
		totalDays = defaultHabitTotalDays
	}
	progress := valueobject.NewProgress(days, totalDays)
	return dto.HabitResponse{
		ID:          string(h.ID()),
		Title:       h.Title(),
		Description: h.Description(),
		Lives:       h.Lives().Count,
		DaysPassed:  days,
		TotalDays:   totalDays,
		Percent:     progress.Percent(),
		Archived:    h.IsArchived(),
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
