package entity

import (
	"time"

	"v2/internal/domain/valueobject"
)

// Habit представляет привычку пользователя.
type Habit struct {
	id                 valueobject.HabitID
	userID             int64
	title              string
	description        string
	totalDays          int
	createdAt          time.Time
	archived           bool
	lives              valueobject.Lives
	lastCompletionDate *time.Time // UTC
	// history хранит даты, когда привычка была отмечена выполненной
	history []time.Time
}

// NewHabit создаёт новую привычку с двумя жизнями по умолчанию.
func NewHabit(userID int64, title string, totalDays int, now time.Time) (*Habit, error) {
	if totalDays <= 0 {
		totalDays = 66
	}
	lid, err := valueobject.NewLives(2, now.UTC())
	if err != nil {
		return nil, err
	}
	return &Habit{
		id:        valueobject.NewHabitID(),
		userID:    userID,
		title:     title,
		totalDays: totalDays,
		createdAt: now.UTC(),
		archived:  false,
		lives:     lid,
		history:   []time.Time{},
	}, nil
}

// ==================== GETTERS ====================

// ID возвращает идентификатор привычки.
func (h *Habit) ID() valueobject.HabitID {
	return h.id
}

// UserID возвращает ID пользователя-владельца привычки.
func (h *Habit) UserID() int64 {
	return h.userID
}

// Title возвращает название привычки.
func (h *Habit) Title() string {
	return h.title
}

// Description возвращает описание привычки.
func (h *Habit) Description() string {
	return h.description
}

// TotalDays возвращает целевую длительность привычки в днях.
func (h *Habit) TotalDays() int {
	return h.totalDays
}

// CreatedAt возвращает время создания привычки (UTC).
func (h *Habit) CreatedAt() time.Time {
	return h.createdAt
}

// IsArchived возвращает статус архивации привычки.
func (h *Habit) IsArchived() bool {
	return h.archived
}

// Lives возвращает текущее состояние жизней (копия структуры).
func (h *Habit) Lives() valueobject.Lives {
	return h.lives
}

// LastCompletionDate возвращает дату последнего выполнения (может быть nil).
func (h *Habit) LastCompletionDate() *time.Time {
	return h.lastCompletionDate
}

// History возвращает копию истории выполнений.
func (h *Habit) History() []time.Time {
	hist := make([]time.Time, len(h.history))
	copy(hist, h.history)
	return hist
}

// ==================== MUTATORS ====================

// MarkCompleted отмечает привычку как выполненную в дату completedAt.
// Сохраняет дату в истории и обновляет LastCompletionDate.
func (h *Habit) MarkCompleted(completedAt time.Time) {
	t := completedAt.UTC()
	h.history = append(h.history, t)
	h.lastCompletionDate = &t
}

// BurnLife уменьшает количество жизней на 1 (если >0) и возвращает true если сгорела жизнь.
func (h *Habit) BurnLife(now time.Time) bool {
	if h.lives.Count <= 0 {
		return false
	}
	h.lives.Count--
	h.lives.LastUpdateDate = now.UTC()
	return true
}

// RestoreLives пробует восстановить жизни согласно логике valueobject.Lives.Restore
func (h *Habit) RestoreLives(now time.Time) {
	h.lives = h.lives.Restore(now.UTC())
}

// SetArchived устанавливает статус архивации привычки.
func (h *Habit) SetArchived(archived bool) {
	h.archived = archived
}

// SetTitle обновляет название привычки.
func (h *Habit) SetTitle(title string) {
	h.title = title
}

// SetDescription обновляет описание привычки.
func (h *Habit) SetDescription(description string) {
	h.description = description
}

// SetID задаёт идентификатор (при загрузке из БД).
func (h *Habit) SetID(id valueobject.HabitID) {
	h.id = id
}

// RehydrateHabit восстанавливает привычку из персистентного слоя.
func RehydrateHabit(
	id valueobject.HabitID,
	userID int64,
	title, description string,
	totalDays int,
	createdAt time.Time,
	archived bool,
	lives valueobject.Lives,
	lastCompletion *time.Time,
	history []time.Time,
) *Habit {
	if totalDays <= 0 {
		totalDays = 66
	}
	h := &Habit{
		id:          id,
		userID:      userID,
		title:       title,
		description: description,
		totalDays:   totalDays,
		createdAt:   createdAt.UTC(),
		archived:    archived,
		lives:       lives,
		history:     make([]time.Time, len(history)),
	}
	copy(h.history, history)
	h.lastCompletionDate = lastCompletion
	return h
}

// AppendToHistory добавляет дату в историю (используется при загрузке из БД).
func (h *Habit) AppendToHistory(t time.Time) {
	h.history = append(h.history, t)
}

// SetHistory заменяет всю историю (используется при восстановлении из БД или в тестах).
func (h *Habit) SetHistory(history []time.Time) {
	h.history = make([]time.Time, len(history))
	copy(h.history, history)
}

// SetLives устанавливает Lives (для восстановления из БД).
func (h *Habit) SetLives(lives valueobject.Lives) {
	h.lives = lives
}

// SetLastCompletionDate устанавливает дату последнего выполнения (для восстановления из БД).
func (h *Habit) SetLastCompletionDate(t *time.Time) {
	h.lastCompletionDate = t
}

// ==================== BUSINESS LOGIC ====================

// DaysPassed возвращает число дней прошедших с момента создания.
// Если жизни == 0 — прогресс обнуляется.
func (h *Habit) DaysPassed(now time.Time) int {
	if h.lives.Count <= 0 {
		return 0
	}
	// считаем от createdAt до now, округляя в днях
	days := int(now.UTC().Truncate(24*time.Hour).Sub(h.createdAt.UTC().Truncate(24*time.Hour)).Hours() / 24)
	if days < 0 {
		days = 0
	}
	maxDays := h.totalDays
	if maxDays <= 0 {
		maxDays = 66
	}
	if days > maxDays {
		days = maxDays
	}
	return days
}
