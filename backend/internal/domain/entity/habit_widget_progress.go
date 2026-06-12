package entity

import "time"

// HabitWidgetProgress хранит дневной runtime-прогресс по виджету привычки.
type HabitWidgetProgress struct {
	habitID        string
	progressDate   time.Time
	currentValue   int
	timerStartedAt *time.Time
	updatedAt      time.Time
}

func NewHabitWidgetProgress(habitID string, progressDate time.Time) *HabitWidgetProgress {
	return &HabitWidgetProgress{
		habitID:      habitID,
		progressDate: progressDate,
	}
}

func RehydrateHabitWidgetProgress(
	habitID string,
	progressDate time.Time,
	currentValue int,
	timerStartedAt *time.Time,
	updatedAt time.Time,
) *HabitWidgetProgress {
	return &HabitWidgetProgress{
		habitID:        habitID,
		progressDate:   progressDate,
		currentValue:   currentValue,
		timerStartedAt: timerStartedAt,
		updatedAt:      updatedAt,
	}
}

func (p *HabitWidgetProgress) HabitID() string {
	return p.habitID
}

func (p *HabitWidgetProgress) ProgressDate() time.Time {
	return p.progressDate
}

func (p *HabitWidgetProgress) CurrentValue() int {
	return p.currentValue
}

func (p *HabitWidgetProgress) TimerStartedAt() *time.Time {
	return p.timerStartedAt
}

func (p *HabitWidgetProgress) UpdatedAt() time.Time {
	return p.updatedAt
}

func (p *HabitWidgetProgress) EffectiveValue(now time.Time) int {
	if p.timerStartedAt == nil {
		return p.currentValue
	}
	elapsed := int(now.UTC().Sub(p.timerStartedAt.UTC()).Seconds())
	if elapsed < 0 {
		elapsed = 0
	}
	return p.currentValue + elapsed
}

func (p *HabitWidgetProgress) Increment(delta int, now time.Time) {
	if delta <= 0 {
		delta = 1
	}
	p.currentValue += delta
	p.updatedAt = now.UTC()
}

func (p *HabitWidgetProgress) StartTimer(now time.Time) {
	if p.timerStartedAt != nil {
		return
	}
	t := now.UTC()
	p.timerStartedAt = &t
	p.updatedAt = t
}

func (p *HabitWidgetProgress) StopTimer(now time.Time) {
	if p.timerStartedAt == nil {
		return
	}
	p.currentValue = p.EffectiveValue(now)
	p.timerStartedAt = nil
	p.updatedAt = now.UTC()
}

func (p *HabitWidgetProgress) SyncTimer(now time.Time) {
	if p.timerStartedAt == nil {
		return
	}
	p.currentValue = p.EffectiveValue(now)
	t := now.UTC()
	p.timerStartedAt = &t
	p.updatedAt = t
}

func (p *HabitWidgetProgress) Reset(now time.Time) {
	p.currentValue = 0
	p.timerStartedAt = nil
	p.updatedAt = now.UTC()
}
