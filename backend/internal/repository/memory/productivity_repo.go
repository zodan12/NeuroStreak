package memory

import (
	"sync"
	"time"

	"v2/internal/domain/entity"
	"v2/internal/domain/valueobject"
)

type productivityKey struct {
	userID int64
	date   string // YYYY-MM-DD
}

type InMemoryProductivityRepo struct {
	mu   sync.RWMutex
	data map[productivityKey]*entity.DailyProductivity
	next int64
}

func NewInMemoryProductivityRepo() *InMemoryProductivityRepo {
	return &InMemoryProductivityRepo{
		data: make(map[productivityKey]*entity.DailyProductivity),
		next: 1,
	}
}

func dateKey(t time.Time) string {
	y, m, d := t.Date()
	return time.Date(y, m, d, 0, 0, 0, 0, t.Location()).Format("2006-01-02")
}

func (r *InMemoryProductivityRepo) Upsert(p *entity.DailyProductivity) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	key := productivityKey{userID: p.UserID(), date: dateKey(p.RatingDate())}
	if existing, ok := r.data[key]; ok {
		if p.Wellbeing() != nil && p.Mood() != nil {
			existing.UpdateAll(p.Score(), *p.Wellbeing(), *p.Mood(), p.UpdatedAt())
		} else {
			existing.UpdateScore(p.Score(), p.UpdatedAt())
		}
		return nil
	}
	r.next++
	p.SetID(r.next)
	r.data[key] = p
	return nil
}

func (r *InMemoryProductivityRepo) GetByUserAndDate(userID int64, date time.Time) (*entity.DailyProductivity, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	p, ok := r.data[productivityKey{userID: userID, date: dateKey(date)}]
	if !ok {
		return nil, nil
	}
	return p, nil
}

func (r *InMemoryProductivityRepo) ListByUserAndDateRange(userID int64, from, to time.Time) ([]*entity.DailyProductivity, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()

	fromS := dateKey(from)
	toS := dateKey(to)
	var list []*entity.DailyProductivity
	for k, p := range r.data {
		if k.userID != userID {
			continue
		}
		if k.date >= fromS && k.date <= toS {
			list = append(list, p)
		}
	}
	// sort by date
	for i := 0; i < len(list); i++ {
		for j := i + 1; j < len(list); j++ {
			if list[j].RatingDate().Before(list[i].RatingDate()) {
				list[i], list[j] = list[j], list[i]
			}
		}
	}
	return list, nil
}

func (r *InMemoryProductivityRepo) DeleteOlderThanForUser(userID int64, before time.Time) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	beforeS := dateKey(before)
	for k := range r.data {
		if k.userID == userID && k.date < beforeS {
			delete(r.data, k)
		}
	}
	return nil
}

// Ensure score validation on insert in tests
func (r *InMemoryProductivityRepo) SaveValidated(userID int64, date time.Time, score int) error {
	sc, err := valueobject.NewProductivityScore(score)
	if err != nil {
		return err
	}
	p := entity.NewDailyProductivity(userID, date, sc, time.Now())
	return r.Upsert(p)
}
