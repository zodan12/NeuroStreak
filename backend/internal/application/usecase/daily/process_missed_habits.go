package daily

import (
	"time"

	"v2/internal/application/port"
	"v2/internal/application/usecase/miniapp"
	"v2/internal/domain/repository"
	pkglog "v2/internal/pkg/log"
)

// ProcessMissedHabitsUseCase — в полночь по локальному времени пользователя
// проверяет пропущенные дни и сжигает жизни.
type ProcessMissedHabitsUseCase struct {
	users        repository.UserRepository
	evaluator    *miniapp.LifeEvaluator
	timeProvider port.TimeProvider
}

func NewProcessMissedHabitsUseCase(
	users repository.UserRepository,
	habits repository.HabitRepository,
	tp port.TimeProvider,
) *ProcessMissedHabitsUseCase {
	return &ProcessMissedHabitsUseCase{
		users:        users,
		evaluator:    miniapp.NewLifeEvaluator(habits),
		timeProvider: tp,
	}
}

func (uc *ProcessMissedHabitsUseCase) Execute() error {
	now := uc.timeProvider.NowUTC()
	users, err := uc.users.ListAll()
	if err != nil {
		return err
	}
	for _, user := range users {
		loc, err := loadLocation(user.Timezone())
		if err != nil {
			loc = now.Location()
		}
		userNow := now.In(loc)
		if userNow.Hour() != 0 || userNow.Minute() > 2 {
			continue
		}
		if err := uc.evaluator.EvaluateForUser(user, now); err != nil {
			pkglog.L.Errorf("missed habits eval failed for user %d: %v", user.ID(), err)
		}
	}
	return nil
}

func loadLocation(tz string) (*time.Location, error) {
	return time.LoadLocation(tz)
}
