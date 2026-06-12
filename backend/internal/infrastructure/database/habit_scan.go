package database

import (
	"database/sql"
	"time"

	"v2/internal/domain/entity"
	"v2/internal/domain/valueobject"
	pkger "v2/internal/pkg/errors"
)

const habitSelectCols = `id, user_id, title, COALESCE(description, ''), COALESCE(total_days, 66), recurrence, widget_config, created_at, archived, lives, last_update_date, last_completion_date`

func scanHabitRow(row *sql.Row, history []time.Time) (*entity.Habit, error) {
	var habitID valueobject.HabitID
	var userID int64
	var title, description string
	var totalDays int
	var recurrenceRaw []byte
	var widgetConfigRaw []byte
	var createdAt time.Time
	var archived bool
	var livesCount int
	var lastUpdateDate time.Time
	var lastCompletionDate sql.NullTime

	err := row.Scan(&habitID, &userID, &title, &description, &totalDays, &recurrenceRaw, &widgetConfigRaw, &createdAt, &archived, &livesCount, &lastUpdateDate, &lastCompletionDate)
	if err == sql.ErrNoRows {
		return nil, pkger.NewNotFound("habit not found")
	}
	if err != nil {
		return nil, pkger.NewRepository("scan failed: %v", err)
	}

	lives, _ := valueobject.NewLives(livesCount, lastUpdateDate)
	var last *time.Time
	if lastCompletionDate.Valid {
		t := lastCompletionDate.Time
		last = &t
	}
	recurrence, err := valueobject.RecurrenceFromJSON(recurrenceRaw)
	if err != nil {
		return nil, pkger.NewRepository("invalid recurrence: %v", err)
	}
	widgetConfig, err := valueobject.WidgetConfigFromJSON(widgetConfigRaw)
	if err != nil {
		return nil, pkger.NewRepository("invalid widget config: %v", err)
	}
	return entity.RehydrateHabit(habitID, userID, title, description, totalDays, recurrence, widgetConfig, createdAt, archived, lives, last, history), nil
}

func scanHabitRows(rows *sql.Rows, loadHistory func(valueobject.HabitID) ([]time.Time, error)) ([]*entity.Habit, error) {
	var habits []*entity.Habit
	for rows.Next() {
		var habitID valueobject.HabitID
		var userID int64
		var title, description string
		var totalDays int
		var recurrenceRaw []byte
		var widgetConfigRaw []byte
		var createdAt time.Time
		var archived bool
		var livesCount int
		var lastUpdateDate time.Time
		var lastCompletionDate sql.NullTime

		if err := rows.Scan(&habitID, &userID, &title, &description, &totalDays, &recurrenceRaw, &widgetConfigRaw, &createdAt, &archived, &livesCount, &lastUpdateDate, &lastCompletionDate); err != nil {
			return nil, pkger.NewRepository("scan failed: %v", err)
		}

		history, _ := loadHistory(habitID)
		lives, _ := valueobject.NewLives(livesCount, lastUpdateDate)
		var last *time.Time
		if lastCompletionDate.Valid {
			t := lastCompletionDate.Time
			last = &t
		}
		recurrence, err := valueobject.RecurrenceFromJSON(recurrenceRaw)
		if err != nil {
			return nil, pkger.NewRepository("invalid recurrence: %v", err)
		}
		widgetConfig, err := valueobject.WidgetConfigFromJSON(widgetConfigRaw)
		if err != nil {
			return nil, pkger.NewRepository("invalid widget config: %v", err)
		}
		habits = append(habits, entity.RehydrateHabit(habitID, userID, title, description, totalDays, recurrence, widgetConfig, createdAt, archived, lives, last, history))
	}
	return habits, rows.Err()
}
