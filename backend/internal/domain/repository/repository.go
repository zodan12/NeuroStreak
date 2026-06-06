package repository

import (
	"time"

	"v2/internal/domain/entity"
	"v2/internal/domain/valueobject"
)

// UserRepository предоставляет доступ к пользователям
type UserRepository interface {
	GetByTelegramID(telegramID int64) (*entity.User, error)
	Save(user *entity.User) error
	ListAll() ([]*entity.User, error)
}

// HabitRepository предоставляет доступ к привычкам
type HabitRepository interface {
	Create(h *entity.Habit) error
	GetByID(id valueobject.HabitID) (*entity.Habit, error)
	ListByUser(userID int64, includeArchived bool) ([]*entity.Habit, error)
	ExistsByUserAndTitle(userID int64, title string) (bool, error)
	Update(h *entity.Habit) error
	Archive(id valueobject.HabitID) error
	Delete(id valueobject.HabitID, userID int64) error
	// History: хранение отметок выполнения
	AppendHistory(id valueobject.HabitID, t time.Time) error
	// Pending checkins: when a checkin was sent and awaiting response
	CreatePendingCheckin(habitID valueobject.HabitID, userID int64, dueAt time.Time) error
	HasOpenPendingCheckin(habitID valueobject.HabitID, now time.Time) (bool, error)
	ListPendingCheckinsDue(before time.Time) ([]PendingCheckin, error)
	DeletePendingCheckin(habitID valueobject.HabitID) error
	DeletePendingCheckinByID(id int64) error
}

// PendingCheckin описывает отправленный чек-ин, ожидающий ответа.
type PendingCheckin struct {
	ID      int64
	HabitID valueobject.HabitID
	UserID  int64
	SentAt  time.Time
	DueAt   time.Time // если не ответил до DueAt — считается как "no"
}
