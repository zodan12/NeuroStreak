package entity

import (
	"time"

	"v2/internal/domain/valueobject"
)

// Habit представляет привычку пользователя.
type Habit struct {
	ID                 valueobject.HabitID `json:"id"`
	UserID             int64               `json:"user_id"`
	Title              string              `json:"title"`
	CreatedAt          time.Time           `json:"created_at"`
	Archived           bool                `json:"archived"`
	Lives              valueobject.Lives   `json:"lives"`
	LastCompletionDate *time.Time          `json:"last_completion_date"` // UTC
	// History хранит даты, когда привычка была отмечена выполненной
	History []time.Time `json:"history"`
}

// NewHabit создаёт новую привычку с двумя жизнями по умолчанию.
func NewHabit(userID int64, title string, now time.Time) (*Habit, error) {
	lid, err := valueobject.NewLives(2, now.UTC())
	if err != nil {
		return nil, err
	}
	return &Habit{
		ID:        valueobject.NewHabitID(),
		UserID:    userID,
		Title:     title,
		CreatedAt: now.UTC(),
		Archived:  false,
		Lives:     lid,
		History:   []time.Time{},
	}, nil
}

// MarkCompleted отмечает привычку как выполненную в дату completedAt.
// Сохраняет дату в истории и обновляет LastCompletionDate.
func (h *Habit) MarkCompleted(completedAt time.Time) {
	t := completedAt.UTC()
	h.History = append(h.History, t)
	h.LastCompletionDate = &t
}

// BurnLife уменьшает количество жизней на 1 (если >0) и возвращает true если сгорела жизнь.
func (h *Habit) BurnLife(now time.Time) bool {
	if h.Lives.Count <= 0 {
		return false
	}
	h.Lives.Count--
	h.Lives.LastUpdateDate = now.UTC()
	return true
}

// RestoreLives пробует восстановить жизни согласно логике valueobject.Lives.Restore
func (h *Habit) RestoreLives(now time.Time) {
	h.Lives = h.Lives.Restore(now.UTC())
}

// DaysPassed возвращает число дней прошедших с момента создания или с первой отметки.
// Если жизни == 0 — прогресс обнуляется.
func (h *Habit) DaysPassed(now time.Time) int {
	if h.Lives.Count <= 0 {
		return 0
	}
	// считаем от CreatedAt до now, округляя в днях
	days := int(now.UTC().Truncate(24*time.Hour).Sub(h.CreatedAt.UTC().Truncate(24*time.Hour)).Hours() / 24)
	if days < 0 {
		days = 0
	}
	if days > 66 {
		days = 66
	}
	return days
}
