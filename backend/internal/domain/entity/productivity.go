package entity

import (
	"time"

	"v2/internal/domain/valueobject"
)

// DailyProductivity — оценка продуктивности пользователя за календарный день.
type DailyProductivity struct {
	id         int64
	userID     int64
	ratingDate time.Time
	score      valueobject.ProductivityScore
	wellbeing  *int
	mood       *int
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

func RehydrateDailyProductivity(id, userID int64, ratingDate time.Time, score valueobject.ProductivityScore, wellbeing, mood *int, createdAt, updatedAt time.Time) *DailyProductivity {
	return &DailyProductivity{
		id:         id,
		userID:     userID,
		ratingDate: dateOnly(ratingDate),
		score:      score,
		wellbeing:  wellbeing,
		mood:       mood,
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
func (p *DailyProductivity) Wellbeing() *int                       { return p.wellbeing }
func (p *DailyProductivity) Mood() *int                            { return p.mood }
func (p *DailyProductivity) CreatedAt() time.Time                  { return p.createdAt }
func (p *DailyProductivity) UpdatedAt() time.Time   { return p.updatedAt }

func (p *DailyProductivity) SetID(id int64) { p.id = id }

func (p *DailyProductivity) UpdateScore(score valueobject.ProductivityScore, now time.Time) {
	p.score = score
	p.updatedAt = now.UTC()
}

func (p *DailyProductivity) UpdateWellbeingMood(wellbeing, mood int, now time.Time) {
	p.wellbeing = &wellbeing
	p.mood = &mood
	p.updatedAt = now.UTC()
}

func (p *DailyProductivity) UpdateAll(score valueobject.ProductivityScore, wellbeing, mood int, now time.Time) {
	p.score = score
	p.wellbeing = &wellbeing
	p.mood = &mood
	p.updatedAt = now.UTC()
}
