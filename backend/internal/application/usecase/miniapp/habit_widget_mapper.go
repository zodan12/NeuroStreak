package miniapp

import (
	"time"

	"v2/internal/application/dto"
	"v2/internal/domain/entity"
	"v2/internal/domain/valueobject"
)

func widgetTodayToDTO(
	progress *entity.HabitWidgetProgress,
	cfg valueobject.HabitWidgetConfig,
	now time.Time,
) *dto.HabitWidgetTodayResponse {
	cfg = cfg.Normalized()
	if cfg.Kind == valueobject.WidgetKindNone || progress == nil || cfg.Target <= 0 {
		return nil
	}
	effective := progress.EffectiveValue(now)
	remaining := cfg.Target - effective
	if remaining < 0 {
		remaining = 0
	}
	var startedAt string
	if t := progress.TimerStartedAt(); t != nil {
		startedAt = t.UTC().Format(time.RFC3339)
	}
	return &dto.HabitWidgetTodayResponse{
		Date:           progress.ProgressDate().Format("2006-01-02"),
		CurrentValue:   progress.CurrentValue(),
		EffectiveValue: effective,
		Target:         cfg.Target,
		RemainingValue: remaining,
		Running:        progress.TimerStartedAt() != nil,
		TimerStartedAt: startedAt,
		TargetReached:  effective >= cfg.Target,
	}
}
