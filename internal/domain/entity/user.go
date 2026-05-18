package entity

import "time"

// User представляет пользователя бота.
// Хранит минимальные данные: ID, TelegramID и timezone.
type User struct {
	id         int64     `json:"id"`
	telegramID int64     `json:"telegram_id"`
	timezone   string    `json:"timezone"` // IANA timezone, например "Europe/Moscow"
	createdAt  time.Time `json:"created_at"`
}

// NewUser создаёт нового пользователя с указанным timezone.
func NewUser(telegramID int64, timezone string) *User {
	return &User{
		telegramID: telegramID,
		timezone:   timezone,
		createdAt:  time.Now().UTC(),
	}
}

// Getter methods for compatibility with usecases
func (u *User) ID() int64 {
	return u.id
}

func (u *User) TelegramID() int64 {
	return u.telegramID
}

func (u *User) Timezone() string {
	return u.timezone
}

func (u *User) CreatedAt() time.Time {
	return u.createdAt
}

// Setter methods (для инициализации из базы данных)
func (u *User) SetID(id int64) {
	u.id = id
}

func (u *User) SetTelegramID(telegramID int64) {
	u.telegramID = telegramID
}

func (u *User) SetTimezone(timezone string) {
	u.timezone = timezone
}

func (u *User) SetCreatedAt(createdAt time.Time) {
	u.createdAt = createdAt
}
