package entity

import "time"

// User представляет пользователя бота.
type User struct {
	id               int64
	telegramID       int64
	timezone         string
	autoThemeEnabled bool
	firstName        string
	lastName         string
	username         string
	photoURL         string
	createdAt        time.Time
}

// NewUser создаёт нового пользователя с указанным timezone.
func NewUser(telegramID int64, timezone string) *User {
	return &User{
		telegramID: telegramID,
		timezone:   timezone,
		createdAt:  time.Now().UTC(),
	}
}

func (u *User) ID() int64 {
	return u.id
}

func (u *User) TelegramID() int64 {
	return u.telegramID
}

func (u *User) Timezone() string {
	return u.timezone
}

func (u *User) FirstName() string {
	return u.firstName
}

func (u *User) LastName() string {
	return u.lastName
}

func (u *User) Username() string {
	return u.username
}

func (u *User) PhotoURL() string {
	return u.photoURL
}

func (u *User) CreatedAt() time.Time {
	return u.createdAt
}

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

func (u *User) SetProfile(firstName, lastName, username, photoURL string) {
	u.firstName = firstName
	u.lastName = lastName
	u.username = username
	u.photoURL = photoURL
}
