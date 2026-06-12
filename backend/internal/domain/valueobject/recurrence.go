package valueobject

import (
	"encoding/json"
	"fmt"
	"sort"

	pkger "v2/internal/pkg/errors"
)

const (
	RecurrenceDaily        = "daily"
	RecurrenceWeeklyFixed  = "weekly_fixed"
	RecurrenceMonthlyFixed = "monthly_fixed"
	RecurrenceInterval     = "interval"
	RecurrenceWeeklyQuota  = "weekly_quota"
)

// Recurrence — правило периодичности выполнения привычки.
type Recurrence struct {
	Kind          string `json:"kind"`
	WeekDays      []int  `json:"week_days,omitempty"`      // 1=Пн … 7=Вс (ISO)
	MonthDays     []int  `json:"month_days,omitempty"`     // 1–31
	IntervalDays  int    `json:"interval_days,omitempty"`  // каждые N дней
	IntervalShift bool   `json:"interval_shift,omitempty"` // сдвиг интервала после выполнения
	WeeklyTarget  int    `json:"weekly_target,omitempty"`  // 1–7 раз в неделю
}

func DefaultRecurrence() Recurrence {
	return Recurrence{Kind: RecurrenceDaily}
}

func (r Recurrence) Validate() error {
	switch r.Kind {
	case RecurrenceDaily, "":
		return nil
	case RecurrenceWeeklyFixed:
		if len(r.WeekDays) == 0 {
			return pkger.NewValidation("week_days required for weekly_fixed")
		}
		for _, d := range r.WeekDays {
			if d < 1 || d > 7 {
				return pkger.NewValidation("week_days must be 1–7")
			}
		}
		return nil
	case RecurrenceMonthlyFixed:
		if len(r.MonthDays) == 0 {
			return pkger.NewValidation("month_days required for monthly_fixed")
		}
		for _, d := range r.MonthDays {
			if d < 1 || d > 31 {
				return pkger.NewValidation("month_days must be 1–31")
			}
		}
		return nil
	case RecurrenceInterval:
		if r.IntervalDays < 1 || r.IntervalDays > 365 {
			return pkger.NewValidation("interval_days must be between 1 and 365")
		}
		return nil
	case RecurrenceWeeklyQuota:
		if r.WeeklyTarget < 1 || r.WeeklyTarget > 7 {
			return pkger.NewValidation("weekly_target must be between 1 and 7")
		}
		return nil
	default:
		return pkger.NewValidation("invalid recurrence kind")
	}
}

func (r Recurrence) Normalized() Recurrence {
	out := r
	if out.Kind == "" {
		out.Kind = RecurrenceDaily
	}
	out.WeekDays = uniqueSortedInts(out.WeekDays)
	out.MonthDays = uniqueSortedInts(out.MonthDays)
	if out.Kind == RecurrenceInterval && out.IntervalDays == 0 {
		out.IntervalDays = 2
	}
	return out
}

func (r Recurrence) ToJSON() ([]byte, error) {
	n := r.Normalized()
	return json.Marshal(n)
}

func RecurrenceFromJSON(data []byte) (Recurrence, error) {
	if len(data) == 0 {
		return DefaultRecurrence(), nil
	}
	var r Recurrence
	if err := json.Unmarshal(data, &r); err != nil {
		return Recurrence{}, pkger.NewValidation("invalid recurrence json")
	}
	r = r.Normalized()
	if err := r.Validate(); err != nil {
		return Recurrence{}, err
	}
	return r, nil
}

// LabelRu — краткое описание для UI.
func (r Recurrence) LabelRu() string {
	switch r.Normalized().Kind {
	case RecurrenceDaily:
		return "Ежедневно"
	case RecurrenceWeeklyFixed:
		names := []string{"", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"}
		parts := make([]string, 0, len(r.WeekDays))
		for _, d := range r.WeekDays {
			if d >= 1 && d <= 7 {
				parts = append(parts, names[d])
			}
		}
		return fmt.Sprintf("По дням: %s", joinParts(parts))
	case RecurrenceMonthlyFixed:
		parts := make([]string, 0, len(r.MonthDays))
		for _, d := range r.MonthDays {
			parts = append(parts, fmt.Sprintf("%d-го", d))
		}
		return fmt.Sprintf("По числам: %s", joinParts(parts))
	case RecurrenceInterval:
		label := intervalLabelRu(r.IntervalDays)
		if r.IntervalShift {
			return label + " · сдвиг после выполнения"
		}
		return label
	case RecurrenceWeeklyQuota:
		return fmt.Sprintf("%d %s в неделю", r.WeeklyTarget, timesWordRu(r.WeeklyTarget))
	default:
		return "Ежедневно"
	}
}

func intervalLabelRu(days int) string {
	switch days {
	case 1:
		return "Каждый день"
	case 2:
		return "Через день"
	default:
		return fmt.Sprintf("Каждые %d дн.", days)
	}
}

func timesWordRu(n int) string {
	mod10 := n % 10
	mod100 := n % 100
	if mod10 == 1 && mod100 != 11 {
		return "раз"
	}
	if mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20) {
		return "раза"
	}
	return "раз"
}

func joinParts(parts []string) string {
	if len(parts) == 0 {
		return "—"
	}
	out := parts[0]
	for i := 1; i < len(parts); i++ {
		out += ", " + parts[i]
	}
	return out
}

func uniqueSortedInts(in []int) []int {
	if len(in) == 0 {
		return nil
	}
	m := make(map[int]struct{}, len(in))
	for _, v := range in {
		m[v] = struct{}{}
	}
	out := make([]int, 0, len(m))
	for v := range m {
		out = append(out, v)
	}
	sort.Ints(out)
	return out
}
