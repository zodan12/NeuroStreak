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

type InMemoryHabitRepo struct {
	mu            sync.RWMutex
	data          map[valueobject.HabitID]*entity.Habit
	widgetProgress map[string]*entity.HabitWidgetProgress
	pendings      []PendingEntry
	lifeEvals     map[string]bool
	lifeAlerts    []repository.LifeAlert
	nextPending   int64
	nextLifeAlert int64
}

func NewInMemoryHabitRepo() *InMemoryHabitRepo {
	return &InMemoryHabitRepo{
		data:           make(map[valueobject.HabitID]*entity.Habit),
		widgetProgress: make(map[string]*entity.HabitWidgetProgress),
		pendings:       make([]PendingEntry, 0),
		lifeEvals:      make(map[string]bool),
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
	utc := t.UTC()
	for _, existing := range h.History() {
		if existing.UTC().Equal(utc) {
			tCopy := utc
			h.SetLastCompletionDate(&tCopy)
			r.data[id] = h
			return nil
		}
	}
	h.AppendToHistory(utc)
	tCopy := utc
	h.SetLastCompletionDate(&tCopy)
	r.data[id] = h
	return nil
}

func (r *InMemoryHabitRepo) DeleteHistoryBetween(id valueobject.HabitID, from, to time.Time) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	h, ok := r.data[id]
	if !ok {
		return errors.New("not found")
	}
	fromUTC := from.UTC()
	toUTC := to.UTC()
	filtered := make([]time.Time, 0, len(h.History()))
	for _, t := range h.History() {
		u := t.UTC()
		if u.Before(fromUTC) || !u.Before(toUTC) {
			filtered = append(filtered, t)
		}
	}
	h.SetHistory(filtered)
	r.data[id] = h
	return nil
}

func widgetProgressKey(id valueobject.HabitID, date time.Time) string {
	return string(id) + "|" + date.Format("2006-01-02")
}

func (r *InMemoryHabitRepo) GetWidgetProgress(id valueobject.HabitID, date time.Time) (*entity.HabitWidgetProgress, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	p := r.widgetProgress[widgetProgressKey(id, date)]
	if p == nil {
		return nil, nil
	}
	return entity.RehydrateHabitWidgetProgress(
		p.HabitID(),
		p.ProgressDate(),
		p.CurrentValue(),
		p.TimerStartedAt(),
		p.UpdatedAt(),
	), nil
}

func (r *InMemoryHabitRepo) UpsertWidgetProgress(progress *entity.HabitWidgetProgress) error {
	if progress == nil {
		return nil
	}
	r.mu.Lock()
	defer r.mu.Unlock()
	key := widgetProgressKey(valueobject.HabitID(progress.HabitID()), progress.ProgressDate())
	r.widgetProgress[key] = entity.RehydrateHabitWidgetProgress(
		progress.HabitID(),
		progress.ProgressDate(),
		progress.CurrentValue(),
		progress.TimerStartedAt(),
		progress.UpdatedAt(),
	)
	return nil
}

func (r *InMemoryHabitRepo) DeleteWidgetProgress(id valueobject.HabitID, date time.Time) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	delete(r.widgetProgress, widgetProgressKey(id, date))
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

func lifeEvalKey(habitID valueobject.HabitID, date time.Time) string {
	y, m, d := date.Date()
	return string(habitID) + "|" + time.Date(y, m, d, 0, 0, 0, 0, date.Location()).Format("2006-01-02")
}

func (r *InMemoryHabitRepo) HasLifeEvaluation(habitID valueobject.HabitID, date time.Time) (bool, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	return r.lifeEvals[lifeEvalKey(habitID, date)], nil
}

func (r *InMemoryHabitRepo) RecordLifeEvaluation(habitID valueobject.HabitID, date time.Time, burned bool) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.lifeEvals[lifeEvalKey(habitID, date)] = true
	return nil
}

func (r *InMemoryHabitRepo) CreateLifeAlert(alert repository.LifeAlert) (int64, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.nextLifeAlert++
	alert.ID = r.nextLifeAlert
	r.lifeAlerts = append(r.lifeAlerts, alert)
	return alert.ID, nil
}

func (r *InMemoryHabitRepo) ListUnreadLifeAlerts(userID int64) ([]repository.LifeAlert, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	out := make([]repository.LifeAlert, 0)
	for _, a := range r.lifeAlerts {
		if a.UserID == userID {
			out = append(out, a)
		}
	}
	return out, nil
}

func (r *InMemoryHabitRepo) DismissLifeAlerts(userID int64, ids []int64) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	idSet := make(map[int64]struct{}, len(ids))
	for _, id := range ids {
		idSet[id] = struct{}{}
	}
	filtered := r.lifeAlerts[:0]
	for _, a := range r.lifeAlerts {
		if a.UserID == userID {
			if _, ok := idSet[a.ID]; ok {
				continue
			}
		}
		filtered = append(filtered, a)
	}
	r.lifeAlerts = filtered
	return nil
}
