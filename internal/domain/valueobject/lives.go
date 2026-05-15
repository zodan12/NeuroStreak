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
    days := int(now.Sub(l.LastUpdateDate).Hours() / 24)
    return days / 7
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

