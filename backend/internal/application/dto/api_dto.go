package dto

// UserResponse — профиль пользователя для Mini App API.
type UserResponse struct {
	ID         int64  `json:"id"`
	TelegramID int64  `json:"telegram_id"`
	FirstName  string `json:"first_name"`
	LastName   string `json:"last_name"`
	Username   string `json:"username"`
	PhotoURL   string `json:"photo_url"`
	Timezone   string `json:"timezone"`
}

// HabitResponse — привычка с прогрессом для Mini App API.
type HabitResponse struct {
	ID              string          `json:"id"`
	Title           string          `json:"title"`
	Description     string          `json:"description"`
	Lives           int             `json:"lives"`
	DaysPassed      int             `json:"days_passed"`
	TotalDays       int             `json:"total_days"`
	Percent         int             `json:"percent"`
	Archived        bool            `json:"archived"`
	Recurrence      HabitRecurrence `json:"recurrence"`
	RecurrenceLabel string          `json:"recurrence_label"`
	LifeRestore     LifeRestoreInfo `json:"life_restore"`
	DueToday        bool            `json:"due_today"`
	CompletedToday  bool            `json:"completed_today"`
	WidgetConfig    HabitWidgetConfig `json:"widget_config"`
	WidgetToday     *HabitWidgetTodayResponse `json:"widget_today,omitempty"`
}

// CreateHabitRequest — тело запроса на создание привычки.
type CreateHabitRequest struct {
	Title      string           `json:"title"`
	TotalDays  int              `json:"total_days"`
	Recurrence *HabitRecurrence `json:"recurrence,omitempty"`
	WidgetConfig *HabitWidgetConfig `json:"widget_config,omitempty"`
}

// UpdateHabitRequest — тело запроса на обновление привычки.
type UpdateHabitRequest struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	WidgetConfig *HabitWidgetConfig `json:"widget_config,omitempty"`
}

type HabitWidgetConfig struct {
	Kind   string `json:"kind"`
	Target int    `json:"target,omitempty"`
}

type HabitWidgetTodayResponse struct {
	Date           string `json:"date"`
	CurrentValue   int    `json:"current_value"`
	EffectiveValue int    `json:"effective_value"`
	Target         int    `json:"target"`
	RemainingValue int    `json:"remaining_value"`
	Running        bool   `json:"running"`
	TimerStartedAt string `json:"timer_started_at,omitempty"`
	TargetReached  bool   `json:"target_reached"`
}

type UpdateHabitWidgetProgressRequest struct {
	Action string `json:"action"`
	Delta  int    `json:"delta,omitempty"`
}

type HabitPresetResponse struct {
	ID           string            `json:"id"`
	Title        string            `json:"title"`
	Description  string            `json:"description,omitempty"`
	TotalDays    int               `json:"total_days,omitempty"`
	Recurrence   *HabitRecurrence  `json:"recurrence,omitempty"`
	WidgetConfig *HabitWidgetConfig `json:"widget_config,omitempty"`
}

// SyncUserRequest — опциональные поля при синхронизации пользователя.
type SyncUserRequest struct {
	Timezone string `json:"timezone"`
}

// ErrorResponse — стандартный ответ об ошибке.
type ErrorResponse struct {
	Error string `json:"error"`
	Code  string `json:"code,omitempty"`
}

// LifeRestoreInfo — обратный отсчёт до восстановления жизни.
type LifeRestoreInfo struct {
	Active    bool   `json:"active"`
	RestoreAt string `json:"restore_at,omitempty"`
	Days      int    `json:"days"`
	Hours     int    `json:"hours"`
	Minutes   int    `json:"minutes"`
}

// LifeAlertResponse — уведомление о сгоревшей жизни.
type LifeAlertResponse struct {
	ID      int64  `json:"id"`
	HabitID string `json:"habit_id"`
	Title   string `json:"title"`
	Message string `json:"message"`
}

// DismissLifeAlertsRequest — пометить уведомления прочитанными.
type DismissLifeAlertsRequest struct {
	IDs []int64 `json:"ids"`
}
