package valueobject

import (
	"sort"
	"time"
)

// IsDueOnCalendarDay — нужно ли выполнять привычку в указанный календарный день (TZ пользователя).
func (r Recurrence) IsDueOnCalendarDay(day time.Time, loc *time.Location, createdAt time.Time, history []time.Time) bool {
	r = r.Normalized()
	d := dateOnlyInLoc(day, loc)

	switch r.Kind {
	case RecurrenceDaily, "":
		return true
	case RecurrenceWeeklyFixed:
		wd := isoWeekday(d)
		for _, w := range r.WeekDays {
			if w == wd {
				return true
			}
		}
		return false
	case RecurrenceMonthlyFixed:
		dom := d.Day()
		for _, m := range r.MonthDays {
			if m == dom {
				return true
			}
		}
		return false
	case RecurrenceInterval:
		return r.isIntervalDue(d, loc, createdAt, history)
	case RecurrenceWeeklyQuota:
		if isCompletedOnCalendarDay(history, d, loc) {
			return true
		}
		target := r.WeeklyTarget
		if target <= 0 {
			target = 1
		}
		return completionsInISOWeek(history, d, loc) < target
	default:
		return true
	}
}

func (r Recurrence) isIntervalDue(day time.Time, loc *time.Location, createdAt time.Time, history []time.Time) bool {
	n := r.IntervalDays
	if n <= 0 {
		n = 1
	}

	if r.IntervalShift && len(history) > 0 {
		last := latestCompletion(history)
		nextDue := dateOnlyInLoc(last, loc).AddDate(0, 0, n)
		return day.Equal(nextDue)
	}

	anchor := dateOnlyInLoc(createdAt, loc)
	if day.Before(anchor) {
		return false
	}
	return calendarDaysBetween(anchor, day)%n == 0
}

func isoWeekday(t time.Time) int {
	w := int(t.Weekday())
	if w == 0 {
		return 7
	}
	return w
}

func dateOnlyInLoc(t time.Time, loc *time.Location) time.Time {
	local := t.In(loc)
	y, m, d := local.Date()
	return time.Date(y, m, d, 0, 0, 0, 0, loc)
}

func calendarDaysBetween(from, to time.Time) int {
	if to.Before(from) {
		return -calendarDaysBetween(to, from)
	}
	y1, m1, d1 := from.Date()
	y2, m2, d2 := to.Date()
	a := time.Date(y1, m1, d1, 0, 0, 0, 0, from.Location())
	b := time.Date(y2, m2, d2, 0, 0, 0, 0, to.Location())
	return int(b.Sub(a).Hours() / 24)
}

func isCompletedOnCalendarDay(history []time.Time, day time.Time, loc *time.Location) bool {
	for _, t := range history {
		if dateOnlyInLoc(t, loc).Equal(day) {
			return true
		}
	}
	return false
}

func latestCompletion(history []time.Time) time.Time {
	sorted := append([]time.Time(nil), history...)
	sort.Slice(sorted, func(i, j int) bool {
		return sorted[i].Before(sorted[j])
	})
	return sorted[len(sorted)-1]
}

func completionsInISOWeek(history []time.Time, day time.Time, loc *time.Location) int {
	monday := startOfISOWeek(day)
	sunday := monday.AddDate(0, 0, 6)
	count := 0
	seen := make(map[string]struct{})
	for _, t := range history {
		d := dateOnlyInLoc(t, loc)
		if d.Before(monday) || d.After(sunday) {
			continue
		}
		key := d.Format("2006-01-02")
		if _, ok := seen[key]; ok {
			continue
		}
		seen[key] = struct{}{}
		count++
	}
	return count
}

func startOfISOWeek(day time.Time) time.Time {
	wd := isoWeekday(day)
	return day.AddDate(0, 0, -(wd - 1))
}
