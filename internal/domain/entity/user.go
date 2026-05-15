package entity

import "time"

// User представляет пользователя бота.
// Хранит минимальные данные: ID, TelegramID и timezone.
type User struct {
	ID         int64     `json:"id"`
	TelegramID int64     `json:"telegram_id"`
	Timezone   string    `json:"timezone"` // IANA timezone, например "Europe/Moscow"
	CreatedAt  time.Time `json:"created_at"`
}

// NewUser создаёт нового пользователя с указанным timezone.
func NewUser(telegramID int64, timezone string) *User {
	return &User{
		TelegramID: telegramID,
		Timezone:   timezone,
		CreatedAt:  time.Now().UTC(),
	}
}
