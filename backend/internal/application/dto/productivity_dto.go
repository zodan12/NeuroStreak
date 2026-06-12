package dto

// ProductivityPeriod — период отображения графика.
type ProductivityPeriod string

const (
	PeriodWeek      ProductivityPeriod = "week"
	PeriodTwoWeeks  ProductivityPeriod = "two_weeks"
	PeriodMonth     ProductivityPeriod = "month"
)

// ProductivityPoint — точка на графике.
type ProductivityPoint struct {
	Date            string `json:"date"` // YYYY-MM-DD
	Score           *int   `json:"score"`
	WellbeingScore  *int   `json:"wellbeing_score,omitempty"`
	MoodScore       *int   `json:"mood_score,omitempty"`
	IsToday         bool   `json:"is_today"`
}

// MonthOption — месяц для селекта.
type MonthOption struct {
	Year  int    `json:"year"`
	Month int    `json:"month"`
	Label string `json:"label"`
}

// ProductivityStatsResponse — данные для графика.
type ProductivityStatsResponse struct {
	Period     ProductivityPeriod  `json:"period"`
	Year       int                 `json:"year,omitempty"`
	Month      int                 `json:"month,omitempty"`
	WeekOffset int                 `json:"week_offset"`
	From       string              `json:"from"`
	To         string              `json:"to"`
	Today              string              `json:"today"`
	TodayScore         *int                `json:"today_score,omitempty"`
	TodayWellbeing     *int                `json:"today_wellbeing,omitempty"`
	TodayMood          *int                `json:"today_mood,omitempty"`
	Points             []ProductivityPoint `json:"points"`
}

// SaveProductivityRequest — сохранение оценки за сегодня.
type SaveProductivityRequest struct {
	Score int `json:"score"`
}

// SaveProductivityResponse — ответ после сохранения.
type SaveProductivityResponse struct {
	Date  string `json:"date"`
	Score int    `json:"score"`
}

// ProductivityMonthsResponse — доступные месяцы.
type ProductivityMonthsResponse struct {
	Months []MonthOption `json:"months"`
}
