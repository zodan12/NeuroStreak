package memory

import (
	"errors"
	"strings"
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
	mu          sync.RWMutex
	data        map[valueobject.HabitID]*entity.Habit
	pendings    []PendingEntry
	nextPending int64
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
	r.data[h.ID()] = h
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

func (r *InMemoryHabitRepo) ExistsByUserAndTitle(userID int64, title string) (bool, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	norm := strings.ToLower(strings.TrimSpace(title))
	for _, h := range r.data {
		if h.UserID() != userID || h.IsArchived() {
			continue
		}
		if strings.ToLower(strings.TrimSpace(h.Title())) == norm {
			return true, nil
		}
	}
	return false, nil
}

func (r *InMemoryHabitRepo) ListByUser(userID int64, includeArchived bool) ([]*entity.Habit, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	res := make([]*entity.Habit, 0)
	for _, h := range r.data {
		if h.UserID() != userID {
			continue
		}
		if h.IsArchived() && !includeArchived {
			continue
		}
		res = append(res, h)
	}
	return res, nil
}

func (r *InMemoryHabitRepo) Update(h *entity.Habit) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	_, ok := r.data[h.ID()]
	if !ok {
		return errors.New("not found")
	}
	r.data[h.ID()] = h
	return nil
}

func (r *InMemoryHabitRepo) Archive(id valueobject.HabitID) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	h, ok := r.data[id]
	if !ok {
		return errors.New("not found")
	}
	h.SetArchived(true)
	r.data[id] = h
	return nil
}

func (r *InMemoryHabitRepo) Delete(id valueobject.HabitID, userID int64) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	h, ok := r.data[id]
	if !ok || h.UserID() != userID {
		return errors.New("not found")
	}
	delete(r.data, id)
	for i, p := range r.pendings {
		if p.HabitID == id {
			r.pendings = append(r.pendings[:i], r.pendings[i+1:]...)
			break
		}
	}
	return nil
}

func (r *InMemoryHabitRepo) AppendHistory(id valueobject.HabitID, t time.Time) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	h, ok := r.data[id]
	if !ok {
		return errors.New("not found")
	}
	h.AppendToHistory(t.UTC())
	h.SetLastCompletionDate(&t)
	r.data[id] = h
	return nil
}

type PendingEntry struct {
	ID      int64
	HabitID valueobject.HabitID
	UserID  int64
	SentAt  time.Time
	DueAt   time.Time
}

func (r *InMemoryHabitRepo) CreatePendingCheckin(habitID valueobject.HabitID, userID int64, dueAt time.Time) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.nextPending++
	r.pendings = append(r.pendings, PendingEntry{
		ID:      r.nextPending,
		HabitID: habitID,
		UserID:  userID,
		SentAt:  time.Now().UTC(),
		DueAt:   dueAt.UTC(),
	})
	return nil
}

func (r *InMemoryHabitRepo) HasOpenPendingCheckin(habitID valueobject.HabitID, now time.Time) (bool, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	for _, p := range r.pendings {
		if p.HabitID == habitID && p.DueAt.After(now.UTC()) {
			return true, nil
		}
	}
	return false, nil
}

func (r *InMemoryHabitRepo) ListPendingCheckinsDue(before time.Time) ([]repository.PendingCheckin, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	res := make([]repository.PendingCheckin, 0)
	for _, p := range r.pendings {
		if !p.DueAt.After(before.UTC()) {
			res = append(res, repository.PendingCheckin{
				ID:      p.ID,
				HabitID: p.HabitID,
				UserID:  p.UserID,
				SentAt:  p.SentAt,
				DueAt:   p.DueAt,
			})
		}
	}
	return res, nil
}

func (r *InMemoryHabitRepo) DeletePendingCheckin(habitID valueobject.HabitID) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	filtered := r.pendings[:0]
	for _, p := range r.pendings {
		if p.HabitID != habitID {
			filtered = append(filtered, p)
		}
	}
	r.pendings = filtered
	return nil
}

func (r *InMemoryHabitRepo) DeletePendingCheckinByID(id int64) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	for i, p := range r.pendings {
		if p.ID == id {
			r.pendings = append(r.pendings[:i], r.pendings[i+1:]...)
			return nil
		}
	}
	return nil
}

