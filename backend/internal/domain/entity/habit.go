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
	recurrence         valueobject.Recurrence
	widgetConfig       valueobject.HabitWidgetConfig
	createdAt          time.Time
	archived           bool
	lives              valueobject.Lives
	lastCompletionDate *time.Time // UTC
	// history хранит даты, когда привычка была отмечена выполненной
	history []time.Time
}

// NewHabit создаёт новую привычку с двумя жизнями по умолчанию.
func NewHabit(userID int64, title string, totalDays int, recurrence valueobject.Recurrence, widgetConfig valueobject.HabitWidgetConfig, now time.Time) (*Habit, error) {
	if totalDays <= 0 {
		totalDays = 66
	}
	recurrence = recurrence.Normalized()
	if err := recurrence.Validate(); err != nil {
		return nil, err
	}
	widgetConfig = widgetConfig.Normalized()
	if err := widgetConfig.Validate(); err != nil {
		return nil, err
	}
	lid, err := valueobject.NewLives(2, now.UTC())
	if err != nil {
		return nil, err
	}
	return &Habit{
		id:         valueobject.NewHabitID(),
		userID:     userID,
		title:      title,
		totalDays:  totalDays,
		recurrence: recurrence,
		widgetConfig: widgetConfig,
		createdAt:  now.UTC(),
		archived:   false,
		lives:      lid,
		history:    []time.Time{},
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

// Recurrence возвращает правило периодичности.
func (h *Habit) Recurrence() valueobject.Recurrence {
	return h.recurrence
}

func (h *Habit) WidgetConfig() valueobject.HabitWidgetConfig {
	return h.widgetConfig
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

func (h *Habit) SetWidgetConfig(cfg valueobject.HabitWidgetConfig) {
	h.widgetConfig = cfg.Normalized()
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
	recurrence valueobject.Recurrence,
	widgetConfig valueobject.HabitWidgetConfig,
	createdAt time.Time,
	archived bool,
	lives valueobject.Lives,
	lastCompletion *time.Time,
	history []time.Time,
) *Habit {
	if totalDays <= 0 {
		totalDays = 66
	}
	recurrence = recurrence.Normalized()
	h := &Habit{
		id:          id,
		userID:      userID,
		title:       title,
		description: description,
		totalDays:   totalDays,
		recurrence:  recurrence,
		widgetConfig: widgetConfig.Normalized(),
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
	h.recalcLastCompletion()
}

// IsDueOnCalendarDay — нужно ли выполнять привычку в указанный день.
func (h *Habit) IsDueOnCalendarDay(day time.Time, loc *time.Location) bool {
	return h.recurrence.IsDueOnCalendarDay(day, loc, h.createdAt, h.history)
}

// IsCompletedOnCalendarDay проверяет отметку выполнения в календарный день (TZ пользователя).
func (h *Habit) IsCompletedOnCalendarDay(day time.Time, loc *time.Location) bool {
	for _, t := range h.history {
		if sameCalendarDay(t, day, loc) {
			return true
		}
	}
	return false
}

// RemoveCompletionsOnCalendarDay убирает отметки за указанный календарный день.
func (h *Habit) RemoveCompletionsOnCalendarDay(day time.Time, loc *time.Location) {
	filtered := make([]time.Time, 0, len(h.history))
	for _, t := range h.history {
		if !sameCalendarDay(t, day, loc) {
			filtered = append(filtered, t)
		}
	}
	h.history = filtered
	h.recalcLastCompletion()
}

func sameCalendarDay(a, b time.Time, loc *time.Location) bool {
	aa := dateOnlyInLoc(a, loc)
	bb := dateOnlyInLoc(b, loc)
	return aa.Equal(bb)
}

func dateOnlyInLoc(t time.Time, loc *time.Location) time.Time {
	local := t.In(loc)
	y, m, d := local.Date()
	return time.Date(y, m, d, 0, 0, 0, 0, loc)
}

func (h *Habit) recalcLastCompletion() {
	if len(h.history) == 0 {
		h.lastCompletionDate = nil
		return
	}
	max := h.history[0]
	for _, t := range h.history[1:] {
		if t.After(max) {
			max = t
		}
	}
	t := max.UTC()
	h.lastCompletionDate = &t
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

// DaysPassed возвращает число успешных дней (уникальные отметки в истории), не больше totalDays.
func (h *Habit) DaysPassed(loc *time.Location) int {
	if h.lives.Count <= 0 {
		return 0
	}
	if loc == nil {
		loc = time.UTC
	}
	seen := make(map[string]struct{}, len(h.history))
	for _, t := range h.history {
		local := t.In(loc)
		y, m, d := local.Date()
		key := time.Date(y, m, d, 0, 0, 0, 0, loc).Format("2006-01-02")
		seen[key] = struct{}{}
	}
	count := len(seen)
	maxDays := h.totalDays
	if maxDays <= 0 {
		maxDays = 66
	}
	if count > maxDays {
		count = maxDays
	}
	return count
}
