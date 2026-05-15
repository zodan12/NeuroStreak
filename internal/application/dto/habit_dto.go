package dto

import "v2/internal/domain/valueobject"

type HabitDTO struct {
    ID     valueobject.HabitID `json:"id"`
    UserID int64                `json:"user_id"`
    Title  string               `json:"title"`
}

