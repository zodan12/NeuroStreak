package valueobject

import (
    "github.com/google/uuid"
)

// HabitID — уникальный идентификатор привычки.
type HabitID string

func NewHabitID() HabitID {
    return HabitID(uuid.NewString())
}

