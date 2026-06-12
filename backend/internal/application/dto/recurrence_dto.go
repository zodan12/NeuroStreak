package dto

import (
	"v2/internal/domain/valueobject"
)

// HabitRecurrence — периодичность привычки (API).
type HabitRecurrence struct {
	Kind          string `json:"kind"`
	WeekDays      []int  `json:"week_days,omitempty"`
	MonthDays     []int  `json:"month_days,omitempty"`
	IntervalDays  int    `json:"interval_days,omitempty"`
	IntervalShift bool   `json:"interval_shift,omitempty"`
	WeeklyTarget  int    `json:"weekly_target,omitempty"`
}

func RecurrenceFromDTO(d HabitRecurrence) valueobject.Recurrence {
	return valueobject.Recurrence{
		Kind:          d.Kind,
		WeekDays:      d.WeekDays,
		MonthDays:     d.MonthDays,
		IntervalDays:  d.IntervalDays,
		IntervalShift: d.IntervalShift,
		WeeklyTarget:  d.WeeklyTarget,
	}
}

func RecurrenceToDTO(r valueobject.Recurrence) HabitRecurrence {
	n := r.Normalized()
	return HabitRecurrence{
		Kind:          n.Kind,
		WeekDays:      n.WeekDays,
		MonthDays:     n.MonthDays,
		IntervalDays:  n.IntervalDays,
		IntervalShift: n.IntervalShift,
		WeeklyTarget:  n.WeeklyTarget,
	}
}
