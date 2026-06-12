package miniapp

import (
	"time"

	"v2/internal/application/dto"
	"v2/internal/domain/repository"
)

// LifeService — уведомления о жизнях и их восстановлении.
type LifeService struct {
	users  repository.UserRepository
	habits repository.HabitRepository
	eval   *LifeEvaluator
}

func NewLifeService(users repository.UserRepository, habits repository.HabitRepository) *LifeService {
	return &LifeService{
		users:  users,
		habits: habits,
		eval:   NewLifeEvaluator(habits),
	}
}

func (s *LifeService) EvaluateForTelegramUser(telegramID int64, now time.Time) error {
	user, err := s.users.GetByTelegramID(telegramID)
	if err != nil {
		return err
	}
	if user == nil {
		return nil
	}
	return s.eval.EvaluateForUser(user, now)
}

func (s *LifeService) ListUnreadAlerts(telegramID int64, now time.Time) ([]dto.LifeAlertResponse, error) {
	user, err := s.users.GetByTelegramID(telegramID)
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, nil
	}
	if err := s.eval.EvaluateForUser(user, now); err != nil {
		return nil, err
	}
	alerts, err := s.habits.ListUnreadLifeAlerts(user.ID())
	if err != nil {
		return nil, err
	}
	out := make([]dto.LifeAlertResponse, 0, len(alerts))
	for _, a := range alerts {
		d, h, m := countdownUntil(now, a.RestoreAt)
		out = append(out, dto.LifeAlertResponse{
			ID:      a.ID,
			HabitID: string(a.HabitID),
			Title:   a.HabitTitle,
			Message: FormatLifeBurnMessage(a.HabitTitle, a.LivesLeft, d, h, m),
		})
	}
	return out, nil
}

func (s *LifeService) DismissAlerts(telegramID int64, ids []int64) error {
	user, err := s.users.GetByTelegramID(telegramID)
	if err != nil {
		return err
	}
	if user == nil {
		return nil
	}
	return s.habits.DismissLifeAlerts(user.ID(), ids)
}

func countdownUntil(now, target time.Time) (days, hours, minutes int) {
	if !now.Before(target) {
		return 0, 0, 0
	}
	rem := target.Sub(now)
	days = int(rem.Hours()) / 24
	hours = int(rem.Hours()) % 24
	minutes = int(rem.Minutes()) % 60
	return days, hours, minutes
}
