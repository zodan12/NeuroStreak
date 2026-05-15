package memory

import (
	"errors"
	"sync"
	"time"

	"v2/internal/domain/entity"
	"v2/internal/domain/repository"
	"v2/internal/domain/valueobject"
)

type DemoHabit struct {
	*entity.Habit
}

type InMemoryHabitRepo struct {
	mu       sync.RWMutex
	data     map[valueobject.HabitID]*entity.Habit
	pendings []PendingEntry
}

func NewInMemoryHabitRepo() *InMemoryHabitRepo {
	return &InMemoryHabitRepo{
		data:     make(map[valueobject.HabitID]*entity.Habit),
		pendings: make([]PendingEntry, 0),
	}
}

func (r *InMemoryHabitRepo) Create(h *entity.Habit) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.data[h.ID] = h
	return nil
}

func (r *InMemoryHabitRepo) GetByID(id valueobject.HabitID) (*entity.Habit, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	h, ok := r.data[id]
	if !ok {
		return nil, errors.New("not found")
	}
	return h, nil
}

func (r *InMemoryHabitRepo) ListByUser(userID int64, includeArchived bool) ([]*entity.Habit, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	res := make([]*entity.Habit, 0)
	for _, h := range r.data {
		if h.UserID != userID {
			continue
		}
		if h.Archived && !includeArchived {
			continue
		}
		res = append(res, h)
	}
	return res, nil
}

func (r *InMemoryHabitRepo) Update(h *entity.Habit) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	_, ok := r.data[h.ID]
	if !ok {
		return errors.New("not found")
	}
	r.data[h.ID] = h
	return nil
}

func (r *InMemoryHabitRepo) Archive(id valueobject.HabitID) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	h, ok := r.data[id]
	if !ok {
		return errors.New("not found")
	}
	h.Archived = true
	r.data[id] = h
	return nil
}

func (r *InMemoryHabitRepo) AppendHistory(id valueobject.HabitID, t time.Time) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	h, ok := r.data[id]
	if !ok {
		return errors.New("not found")
	}
	h.History = append(h.History, t.UTC())
	h.LastCompletionDate = &t
	r.data[id] = h
	return nil
}

type PendingEntry struct {
	HabitID valueobject.HabitID
	UserID  int64
	SentAt  time.Time
	DueAt   time.Time
}

func (r *InMemoryHabitRepo) CreatePendingCheckin(habitID valueobject.HabitID, userID int64, dueAt time.Time) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.pendings = append(r.pendings, PendingEntry{
		HabitID: habitID,
		UserID:  userID,
		SentAt:  time.Now().UTC(),
		DueAt:   dueAt.UTC(),
	})
	return nil
}

func (r *InMemoryHabitRepo) ListPendingCheckinsDue(before time.Time) ([]repository.PendingCheckin, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	res := make([]repository.PendingCheckin, 0)
	now := time.Now().UTC()
	for i := 0; i < len(r.pendings); {
		p := r.pendings[i]
		if p.DueAt.Before(before) || p.DueAt.Equal(before) {
			res = append(res, repository.PendingCheckin{
				HabitID: p.HabitID,
				UserID:  p.UserID,
				SentAt:  p.SentAt,
				DueAt:   p.DueAt,
			})
			// remove element i
			r.pendings = append(r.pendings[:i], r.pendings[i+1:]...)
			continue
		}
		i++
	}
	_ = now
	return res, nil
}

func (r *InMemoryHabitRepo) DeletePendingCheckin(habitID valueobject.HabitID) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	for i := 0; i < len(r.pendings); {
		if r.pendings[i].HabitID == habitID {
			r.pendings = append(r.pendings[:i], r.pendings[i+1:]...)
			continue
		}
		i++
	}
	return nil
}

func (r *InMemoryHabitRepo) CreateDemoHabit(userID int64, title string, now time.Time) (*DemoHabit, error) {
	h, err := entity.NewHabit(userID, title, now)
	if err != nil {
		return nil, err
	}
	r.Create(h)
	return &DemoHabit{Habit: h}, nil
}
