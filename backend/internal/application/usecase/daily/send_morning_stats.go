package daily

import (
	"fmt"
	"time"

	"v2/internal/application/port"
	"v2/internal/domain/repository"
	pkglog "v2/internal/pkg/log"
)

// SendMorningStatsUseCase собирает статистику по привычкам пользователя и отправляет утром в 9:00
type SendMorningStatsUseCase struct {
	users        repository.UserRepository
	habits       repository.HabitRepository
	notifier     port.Notifier
	timeProvider port.TimeProvider
	motivation   string
}

func NewSendMorningStatsUseCase(u repository.UserRepository, h repository.HabitRepository, n port.Notifier, tp port.TimeProvider, motivation string) *SendMorningStatsUseCase {
	return &SendMorningStatsUseCase{users: u, habits: h, notifier: n, timeProvider: tp, motivation: motivation}
}

// Execute отправляет утренние сообщения всем пользователям
func (uc *SendMorningStatsUseCase) Execute() error {
	now := uc.timeProvider.NowUTC()
	users, err := uc.users.ListAll()
	if err != nil {
		return err
	}
	for _, user := range users {
		// получаем привычки пользователя
		hs, err := uc.habits.ListByUser(user.ID(), false)
		if err != nil {
			pkglog.L.Errorf("failed to list habits for user %d: %v", user.ID(), err)
			continue
		}
		// convert now to user's timezone
		loc, err := time.LoadLocation(user.Timezone())
		if err != nil {
			loc = time.UTC
		}
		userNow := now.In(loc)
		// only send at 9:00 local time
		if userNow.Hour() != 9 {
			continue
		}
		// build message
		for _, h := range hs {
			// restore lives if possible
			h.RestoreLives(now)
			days := h.DaysPassed(loc)
			if h.Lives().Count <= 0 {
				days = 0
			}
			totalDays := h.TotalDays()
			if totalDays <= 0 {
				totalDays = 66
			}
			progress := days
			percent := 0
			if h.Lives().Count > 0 {
				if progress > totalDays {
					progress = totalDays
				}
				percent = int(float64(progress) / float64(totalDays) * 100)
			}
			hearts := ""
			switch h.Lives().Count {
			case 2:
				hearts = "❤️ 2/2"
			case 1:
				hearts = "❤️ 1/2"
			default:
				hearts = "💀 0/2"
			}
			msg := fmt.Sprintf("%s\nДни: %d/%d\nПрогресс: %d%%\nЖизни: %s\n%s", h.Title(), progress, totalDays, percent, hearts, uc.motivation)
			if err := uc.notifier.SendMorning(user.TelegramID(), msg); err != nil {
				pkglog.L.Errorf("failed to send morning to %d: %v", user.TelegramID(), err)
			}
		}
	}
	return nil
}
