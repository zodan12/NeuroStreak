package entity

import (
	"testing"
	"time"

	"v2/internal/domain/valueobject"
)

func TestHabitDaysPassedFromHistory(t *testing.T) {
	loc, _ := time.LoadLocation("Europe/Moscow")
	created := time.Date(2026, 6, 1, 10, 0, 0, 0, loc)
	h, err := NewHabit(1, "Test", 66, valueobject.DefaultRecurrence(), valueobject.DefaultWidgetConfig(), created)
	if err != nil {
		t.Fatal(err)
	}

	if got := h.DaysPassed(loc); got != 0 {
		t.Fatalf("expected 0, got %d", got)
	}

	h.MarkCompleted(time.Date(2026, 6, 5, 9, 0, 0, 0, loc))
	h.MarkCompleted(time.Date(2026, 6, 5, 21, 0, 0, 0, loc))
	h.MarkCompleted(time.Date(2026, 6, 7, 9, 0, 0, 0, loc))

	if got := h.DaysPassed(loc); got != 2 {
		t.Fatalf("expected 2 unique days, got %d", got)
	}
}

func TestHabitDaysPassedZeroWhenNoLives(t *testing.T) {
	loc := time.UTC
	h, _ := NewHabit(1, "Test", 10, valueobject.DefaultRecurrence(), valueobject.DefaultWidgetConfig(), time.Now())
	h.MarkCompleted(time.Now())
	h.SetLives(valueobject.Lives{Count: 0})

	if got := h.DaysPassed(loc); got != 0 {
		t.Fatalf("expected 0 with no lives, got %d", got)
	}
}
