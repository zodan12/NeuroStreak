package valueobject

import (
	"errors"
	"time"
)

// Lives хранит количество жизней и дату последнего обновления жизней.
type Lives struct {
	Count          int       `json:"count"`
	LastUpdateDate time.Time `json:"last_update_date"` // UTC
}

const MaxLives = 2

var (
	ErrInvalidLives = errors.New("invalid lives value")
)

// NewLives создает структуру Lives. Count должен быть в диапазоне [0, MaxLives]
func NewLives(count int, lastUpdate time.Time) (Lives, error) {
	if count < 0 || count > MaxLives {
		return Lives{}, ErrInvalidLives
	}
	return Lives{Count: count, LastUpdateDate: lastUpdate.UTC()}, nil
}

// CanRestore проверяет, сколько жизней можно восстановить с момента lastUpdate до now.
// Восстановление происходит 1 жизнь каждые 7 дней.
func (l Lives) CanRestore(now time.Time) int {
	if l.Count >= MaxLives {
		return 0
	}
	days := int(now.UTC().Sub(l.LastUpdateDate).Hours() / 24)
	return days / 7
}

const lifeRestorePeriod = 7 * 24 * time.Hour

// NextRestoreAt — когда восстановится следующая жизнь (nil если уже полные).
func (l Lives) NextRestoreAt(now time.Time) *time.Time {
	if l.Count >= MaxLives {
		return nil
	}
	next := l.LastUpdateDate.Add(lifeRestorePeriod)
	if !now.UTC().Before(next) {
		return nil
	}
	t := next.UTC()
	return &t
}

// CountdownToRestore — оставшееся время до следующей жизни.
func (l Lives) CountdownToRestore(now time.Time) (days, hours, minutes int, active bool) {
	if l.Count >= MaxLives {
		return 0, 0, 0, false
	}
	next := l.LastUpdateDate.Add(lifeRestorePeriod)
	if !now.UTC().Before(next) {
		return 0, 0, 0, false
	}
	rem := next.Sub(now.UTC())
	if rem < 0 {
		rem = 0
	}
	days = int(rem.Hours()) / 24
	hours = int(rem.Hours()) % 24
	minutes = int(rem.Minutes()) % 60
	return days, hours, minutes, true
}

// Restore применяет восстановление жизней и обновляет LastUpdateDate соответствующим образом.
func (l Lives) Restore(now time.Time) Lives {
	can := l.CanRestore(now)
	if can <= 0 {
		return l
	}
	newCount := l.Count + can
	if newCount > MaxLives {
		newCount = MaxLives
	}
	// сдвигаем LastUpdateDate вперёд на количество восстановленных периодов
	daysToAdd := can * 7
	l.Count = newCount
	l.LastUpdateDate = l.LastUpdateDate.Add(time.Duration(daysToAdd) * 24 * time.Hour)
	return l
}
