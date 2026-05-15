package valueobject

import "math"

// Progress хранит информацию о прогрессе привычки.
type Progress struct {
    DaysPassed int `json:"days_passed"`
    TotalDays  int `json:"total_days"`
}

func NewProgress(daysPassed int, totalDays int) Progress {
    if totalDays <= 0 {
        totalDays = 66
    }
    if daysPassed < 0 {
        daysPassed = 0
    }
    if daysPassed > totalDays {
        daysPassed = totalDays
    }
    return Progress{DaysPassed: daysPassed, TotalDays: totalDays}
}

func (p Progress) Percent() int {
    if p.TotalDays == 0 {
        return 0
    }
    percent := int(math.Round(float64(p.DaysPassed) / float64(p.TotalDays) * 100))
    if percent > 100 {
        percent = 100
    }
    return percent
}

