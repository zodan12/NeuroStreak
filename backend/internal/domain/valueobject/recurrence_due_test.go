package valueobject

import (
	"testing"
	"time"
)

func moscow() *time.Location {
	loc, _ := time.LoadLocation("Europe/Moscow")
	return loc
}

func TestRecurrenceWeeklyFixedDue(t *testing.T) {
	loc := moscow()
	r := Recurrence{Kind: RecurrenceWeeklyFixed, WeekDays: []int{6, 7}} // Сб, Вс
	created := time.Date(2026, 1, 1, 10, 0, 0, 0, loc)

	monday := time.Date(2026, 6, 8, 12, 0, 0, 0, loc) // Mon
	saturday := time.Date(2026, 6, 13, 12, 0, 0, 0, loc)

	if r.IsDueOnCalendarDay(monday, loc, created, nil) {
		t.Fatal("Monday should not be due for Sat/Sun habit")
	}
	if !r.IsDueOnCalendarDay(saturday, loc, created, nil) {
		t.Fatal("Saturday should be due")
	}
}

func TestRecurrenceIntervalShift(t *testing.T) {
	loc := moscow()
	r := Recurrence{Kind: RecurrenceInterval, IntervalDays: 3, IntervalShift: true}
	created := time.Date(2026, 6, 1, 10, 0, 0, 0, loc)
	done := time.Date(2026, 6, 1, 18, 0, 0, 0, loc)
	history := []time.Time{done}

	nextDue := time.Date(2026, 6, 4, 12, 0, 0, 0, loc)
	between := time.Date(2026, 6, 2, 12, 0, 0, 0, loc)

	if r.IsDueOnCalendarDay(between, loc, created, history) {
		t.Fatal("day 2 should not be due after completion with shift")
	}
	if !r.IsDueOnCalendarDay(nextDue, loc, created, history) {
		t.Fatal("day 4 should be due (1 + 3)")
	}
}

func TestRecurrenceWeeklyQuota(t *testing.T) {
	loc := moscow()
	r := Recurrence{Kind: RecurrenceWeeklyQuota, WeeklyTarget: 2}
	created := time.Date(2026, 1, 1, 10, 0, 0, 0, loc)
	mon := time.Date(2026, 6, 8, 12, 0, 0, 0, loc)
	wed := time.Date(2026, 6, 10, 12, 0, 0, 0, loc)

	history := []time.Time{
		time.Date(2026, 6, 8, 9, 0, 0, 0, loc),
		time.Date(2026, 6, 9, 9, 0, 0, 0, loc),
	}

	if !r.IsDueOnCalendarDay(mon, loc, created, history) {
		t.Fatal("already completed days should stay due for uncheck")
	}
	if r.IsDueOnCalendarDay(wed, loc, created, history) {
		t.Fatal("quota met — Wednesday should not be due")
	}
}
