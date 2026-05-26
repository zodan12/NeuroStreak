package repository

import (
	"time"

	"v2/internal/domain/entity"
)

// ProductivityRepository — хранение оценок продуктивности (ретеншн 3 месяца).
type ProductivityRepository interface {
	Upsert(p *entity.DailyProductivity) error
	GetByUserAndDate(userID int64, date time.Time) (*entity.DailyProductivity, error)
	ListByUserAndDateRange(userID int64, from, to time.Time) ([]*entity.DailyProductivity, error)
	DeleteOlderThanForUser(userID int64, before time.Time) error
}
