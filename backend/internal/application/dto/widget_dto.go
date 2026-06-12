package dto

import "v2/internal/domain/valueobject"

func WidgetConfigFromDTO(d HabitWidgetConfig) valueobject.HabitWidgetConfig {
	return valueobject.HabitWidgetConfig{
		Kind:   d.Kind,
		Target: d.Target,
	}
}

func WidgetConfigToDTO(c valueobject.HabitWidgetConfig) HabitWidgetConfig {
	n := c.Normalized()
	return HabitWidgetConfig{
		Kind:   n.Kind,
		Target: n.Target,
	}
}
