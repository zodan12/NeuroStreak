package miniapp

import "v2/internal/application/dto"

// PopularHabits — предустановленный список популярных привычек для Mini App.
var PopularHabits = []dto.HabitPresetResponse{
	{ID: "morning-meditation", Title: "Утренняя медитация", TotalDays: 66, Recurrence: &dto.HabitRecurrence{Kind: "daily"}},
	{ID: "water-8", Title: "Вода 8 стаканов", TotalDays: 66, Recurrence: &dto.HabitRecurrence{Kind: "daily"}, WidgetConfig: &dto.HabitWidgetConfig{Kind: "counter", Target: 8}},
	{ID: "reading-30", Title: "Чтение 30 мин", TotalDays: 66, Recurrence: &dto.HabitRecurrence{Kind: "daily"}, WidgetConfig: &dto.HabitWidgetConfig{Kind: "timer", Target: 1800}},
	{ID: "exercise", Title: "Зарядка", TotalDays: 66, Recurrence: &dto.HabitRecurrence{Kind: "daily"}},
	{ID: "walk-10000", Title: "Прогулка 10 000 шагов", TotalDays: 66, Recurrence: &dto.HabitRecurrence{Kind: "daily"}, WidgetConfig: &dto.HabitWidgetConfig{Kind: "counter", Target: 10}},
	{ID: "gratitude", Title: "Дневник благодарности", TotalDays: 66, Recurrence: &dto.HabitRecurrence{Kind: "daily"}},
	{ID: "early-rise", Title: "Ранний подъём", TotalDays: 66, Recurrence: &dto.HabitRecurrence{Kind: "daily"}},
	{ID: "no-socials", Title: "Без соцсетей", TotalDays: 30, Recurrence: &dto.HabitRecurrence{Kind: "daily"}},
	{ID: "sleep", Title: "Здоровый сон", TotalDays: 66, Recurrence: &dto.HabitRecurrence{Kind: "daily"}},
	{ID: "language", Title: "Изучение языка", TotalDays: 66, Recurrence: &dto.HabitRecurrence{Kind: "daily", WeeklyTarget: 5}},
}
