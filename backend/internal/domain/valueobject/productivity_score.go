package valueobject

import pkger "v2/internal/pkg/errors"

// ProductivityScore — оценка продуктивности дня (1–10).
type ProductivityScore int

const (
	MinProductivityScore ProductivityScore = 1
	MaxProductivityScore ProductivityScore = 10
)

func NewProductivityScore(v int) (ProductivityScore, error) {
	if v < int(MinProductivityScore) || v > int(MaxProductivityScore) {
		return 0, pkger.NewValidation("score must be between 1 and 10")
	}
	return ProductivityScore(v), nil
}

func (s ProductivityScore) Int() int {
	return int(s)
}
