package entity

import (
	"time"

	"v2/internal/domain/valueobject"
)

// DailyProductivity — оценка продуктивности пользователя за календарный день.
type DailyProductivity struct {
	id         int64
	userID     int64
	ratingDate time.Time // дата в часовом поясе пользователя (00:00)
	score      valueobject.ProductivityScore
	createdAt  time.Time
	updatedAt  time.Time
}

func NewDailyProductivity(userID int64, ratingDate time.Time, score valueobject.ProductivityScore, now time.Time) *DailyProductivity {
	d := dateOnly(ratingDate)
	return &DailyProductivity{
		userID:     userID,
		ratingDate: d,
		score:      score,
		createdAt:  now.UTC(),
		updatedAt:  now.UTC(),
	}
}

func RehydrateDailyProductivity(id, userID int64, ratingDate time.Time, score valueobject.ProductivityScore, createdAt, updatedAt time.Time) *DailyProductivity {
	return &DailyProductivity{
		id:         id,
		userID:     userID,
		ratingDate: dateOnly(ratingDate),
		score:      score,
		createdAt:  createdAt.UTC(),
		updatedAt:  updatedAt.UTC(),
	}
}

func dateOnly(t time.Time) time.Time {
	y, m, d := t.Date()
	return time.Date(y, m, d, 0, 0, 0, 0, t.Location())
}

func (p *DailyProductivity) ID() int64              { return p.id }
func (p *DailyProductivity) UserID() int64          { return p.userID }
func (p *DailyProductivity) RatingDate() time.Time  { return p.ratingDate }
func (p *DailyProductivity) Score() valueobject.ProductivityScore { return p.score }
func (p *DailyProductivity) CreatedAt() time.Time   { return p.createdAt }
func (p *DailyProductivity) UpdatedAt() time.Time   { return p.updatedAt }

func (p *DailyProductivity) SetID(id int64) { p.id = id }

func (p *DailyProductivity) UpdateScore(score valueobject.ProductivityScore, now time.Time) {
	p.score = score
	p.updatedAt = now.UTC()
}
