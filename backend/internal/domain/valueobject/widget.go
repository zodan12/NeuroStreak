package valueobject

import (
	"encoding/json"

	pkger "v2/internal/pkg/errors"
)

const (
	WidgetKindNone    = "none"
	WidgetKindCounter = "counter"
	WidgetKindTimer   = "timer"
)

// HabitWidgetConfig хранит тип дневного виджета и его цель.
type HabitWidgetConfig struct {
	Kind   string `json:"kind"`
	Target int    `json:"target,omitempty"`
}

func DefaultWidgetConfig() HabitWidgetConfig {
	return HabitWidgetConfig{Kind: WidgetKindNone}
}

func (c HabitWidgetConfig) Normalized() HabitWidgetConfig {
	out := c
	if out.Kind == "" {
		out.Kind = WidgetKindNone
	}
	if out.Kind == WidgetKindNone {
		out.Target = 0
	}
	return out
}

func (c HabitWidgetConfig) Validate() error {
	c = c.Normalized()
	switch c.Kind {
	case WidgetKindNone:
		return nil
	case WidgetKindCounter, WidgetKindTimer:
		if c.Target <= 0 {
			return pkger.NewValidation("widget target must be positive")
		}
		return nil
	default:
		return pkger.NewValidation("invalid widget kind")
	}
}

func WidgetConfigFromJSON(data []byte) (HabitWidgetConfig, error) {
	if len(data) == 0 {
		return DefaultWidgetConfig(), nil
	}
	var cfg HabitWidgetConfig
	if err := json.Unmarshal(data, &cfg); err != nil {
		return HabitWidgetConfig{}, pkger.NewValidation("invalid widget config json")
	}
	cfg = cfg.Normalized()
	if err := cfg.Validate(); err != nil {
		return HabitWidgetConfig{}, err
	}
	return cfg, nil
}

func (c HabitWidgetConfig) ToJSON() ([]byte, error) {
	cfg := c.Normalized()
	if err := cfg.Validate(); err != nil {
		return nil, err
	}
	return json.Marshal(cfg)
}
