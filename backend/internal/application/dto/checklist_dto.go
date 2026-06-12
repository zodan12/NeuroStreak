package dto

// ChecklistHabitItem — привычка в ежедневном чек-листе.
type ChecklistHabitItem struct {
	ID             string `json:"id"`
	Title          string `json:"title"`
	CompletedToday bool   `json:"completed_today"`
	DueToday       bool   `json:"due_today"`
}

// TodayChecklistResponse — состояние чек-листа за сегодня.
type TodayChecklistResponse struct {
	Date              string               `json:"date"`
	Habits            []ChecklistHabitItem `json:"habits"`
	ProductivityScore *int                 `json:"productivity_score,omitempty"`
	WellbeingScore    *int                 `json:"wellbeing_score,omitempty"`
	MoodScore         *int                 `json:"mood_score,omitempty"`
}

// SaveChecklistRequest — сохранение чек-листа за сегодня.
type SaveChecklistRequest struct {
	CompletedHabitIDs []string `json:"completed_habit_ids"`
	ProductivityScore int      `json:"productivity_score"`
	WellbeingScore    int      `json:"wellbeing_score"`
	MoodScore         int      `json:"mood_score"`
}

// SaveChecklistResponse — ответ после сохранения.
type SaveChecklistResponse struct {
	Date              string `json:"date"`
	ProductivityScore int    `json:"productivity_score"`
	WellbeingScore    int    `json:"wellbeing_score"`
	MoodScore         int    `json:"mood_score"`
}
