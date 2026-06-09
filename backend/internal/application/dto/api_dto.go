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
	ID          string `json:"id"`
	Title       string `json:"title"`
	Description string `json:"description"`
	Lives       int    `json:"lives"`
	DaysPassed  int    `json:"days_passed"`
	TotalDays   int    `json:"total_days"`
	Percent     int    `json:"percent"`
	Archived    bool   `json:"archived"`
}

// CreateHabitRequest — тело запроса на создание привычки.
type CreateHabitRequest struct {
	Title     string `json:"title"`
	TotalDays int    `json:"total_days"`
}

// UpdateHabitRequest — тело запроса на обновление привычки.
type UpdateHabitRequest struct {
	Title       string `json:"title"`
	Description string `json:"description"`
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
