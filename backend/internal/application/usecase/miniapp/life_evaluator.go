package miniapp

import (
	"fmt"
	"time"

	"v2/internal/domain/entity"
	"v2/internal/domain/repository"
)

// LifeEvaluator — проверка пропущенных дней и сгорание жизней.
type LifeEvaluator struct {
	habits repository.HabitRepository
}

func NewLifeEvaluator(habits repository.HabitRepository) *LifeEvaluator {
	return &LifeEvaluator{habits: habits}
}

// EvaluateForUser проверяет все завершённые дни до вчера включительно.
// Вызывается при открытии приложения и из cron в полночь.
func (e *LifeEvaluator) EvaluateForUser(user *entity.User, now time.Time) error {
	loc := loadLocation(user.Timezone())
	localNow := now.In(loc)
	today := dateOnlyLocal(localNow)
	yesterday := today.AddDate(0, 0, -1)

	hs, err := e.habits.ListByUser(user.ID(), false)
	if err != nil {
		return err
	}

	for _, h := range hs {
		if err := e.evaluateHabit(user, h, loc, today, yesterday, now); err != nil {
			return err
		}
	}
	return nil
}

func (e *LifeEvaluator) evaluateHabit(
	user *entity.User,
	h *entity.Habit,
	loc *time.Location,
	today, yesterday, now time.Time,
) error {
	createdDay := dateOnlyLocal(h.CreatedAt().In(loc))
	if yesterday.Before(createdDay) {
		return nil
	}

	for day := createdDay; !day.After(yesterday); day = day.AddDate(0, 0, 1) {
		evaluated, err := e.habits.HasLifeEvaluation(h.ID(), day)
		if err != nil {
			return err
		}
		if evaluated {
			continue
		}

		fresh, err := e.habits.GetByID(h.ID())
		if err != nil {
			return err
		}
		h = fresh

		hist := historyOnOrBefore(h.History(), day, loc)
		due := h.Recurrence().IsDueOnCalendarDay(day, loc, h.CreatedAt(), hist)
		completed := h.IsCompletedOnCalendarDay(day, loc)

		burned := false
		if due && !completed && h.Lives().Count > 0 {
			if h.BurnLife(now) {
				burned = true
				lives := h.Lives()
				restoreAt := now.UTC().Add(7 * 24 * time.Hour)
				if next := lives.NextRestoreAt(now); next != nil {
					restoreAt = *next
				}
				if _, err := e.habits.CreateLifeAlert(repository.LifeAlert{
					UserID:     user.ID(),
					HabitID:    h.ID(),
					HabitTitle: h.Title(),
					MissedDate: day,
					LivesLeft:  lives.Count,
					RestoreAt:  restoreAt,
					CreatedAt:  now.UTC(),
				}); err != nil {
					return err
				}
				if err := e.habits.Update(h); err != nil {
					return err
				}
			}
		}

		if err := e.habits.RecordLifeEvaluation(h.ID(), day, burned); err != nil {
			return err
		}
	}
	return nil
}

func historyOnOrBefore(history []time.Time, day time.Time, loc *time.Location) []time.Time {
	out := make([]time.Time, 0, len(history))
	for _, t := range history {
		d := dateOnlyLocal(t.In(loc))
		if !d.After(day) {
			out = append(out, t)
		}
	}
	return out
}

func FormatRestoreCountdown(days, hours, minutes int) string {
	return fmt.Sprintf("%d д. %d ч. %d мин.", days, hours, minutes)
}

func FormatLifeBurnMessage(title string, livesLeft int, days, hours, minutes int) string {
	return fmt.Sprintf(
		"Сгорела жизнь у привычки «%s». Осталось %d/2. Восстановление через: %s",
		title,
		livesLeft,
		FormatRestoreCountdown(days, hours, minutes),
	)
}
