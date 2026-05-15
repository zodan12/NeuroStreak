    h, err := uc.habits.GetByID(habitID)
    if err != nil {
        pkglog.L.Errorf("habit get by id failed %s: %v", habitID, err)
        return pkger.NewNotFound("habit %s not found", habitID)
    }
    now := uc.timeProvider.NowUTC()

    // Удаляем pending checkin (пользователь ответил)
    _ = uc.habits.DeletePendingCheckin(habitID)

    if answer == "yes" {
        // отмечаем выполнение
        h.MarkCompleted(now)
        if err := uc.habits.AppendHistory(habitID, now); err != nil {
            pkglog.L.Errorf("append history failed for %s: %v", habitID, err)
            return pkger.NewRepository("append history failed: %v", err)
        }
        return uc.habits.Update(h)
    }
    // если ответ "no" или любой другой — сгорает жизнь
    burned := h.BurnLife(now)
    if !burned {
        // если жизней не осталось, ничего не делаем
        if err := uc.habits.Update(h); err != nil {
            pkglog.L.Errorf("failed to update habit %s: %v", habitID, err)
            return pkger.NewRepository("update failed: %v", err)
        }
        return nil
    }
    if err := uc.habits.Update(h); err != nil {
        pkglog.L.Errorf("failed to update habit after burn %s: %v", habitID, err)
        return pkger.NewRepository("update failed: %v", err)
    }
    // возможно, отправить уведомление пользователю об утрате жизни
    if burned {
        note := fmt.Sprintf("У вас сгорела жизнь у привычки %s. Осталось %d/2", h.Title, h.Lives.Count)
        // best-effort notify
        if err := uc.notifier.SendMorning(userTelegramID, note); err != nil {
            pkglog.L.Warnf("failed to notify user %d about burned life: %v", userTelegramID, err)
        }
    }
    return nil
    now := uc.timeProvider.NowUTC()
    users, err := uc.users.ListAll()
    if err != nil {
        return err
    }
    for _, user := range users {
        hs, err := uc.habits.ListByUser(user.ID, false)
        if err != nil {
            pkglog.L.Errorf("failed to list habits for user %d: %v", user.ID, err)
            continue
        }
        loc, err := time.LoadLocation(user.Timezone)
        if err != nil {
            loc = time.UTC
        }
        userNow := now.In(loc)
        if userNow.Hour() != 20 {
            continue
        }
        for _, h := range hs {
            // Build callback data to identify habit
            cb := fmt.Sprintf("checkin:%s", string(h.ID))
            msg := fmt.Sprintf("Выполнил ли ты сегодня привычку: %s?", h.Title)
            if err := uc.notifier.SendEveningCheckIn(user.TelegramID, msg, cb); err != nil {
                pkglog.L.Errorf("failed to send evening checkin to %d: %v", user.TelegramID, err)
            }
            // Создаём запись pending checkin с dueAt = now + 12 часов
            // Если пользователь не ответит до этого времени — жизнь сгорит
            dueAt := now.Add(12 * time.Hour)
            if err := uc.habits.CreatePendingCheckin(h.ID, user.ID, dueAt); err != nil {
                pkglog.L.Errorf("failed to create pending checkin for habit %s: %v", h.ID, err)
            }
        }
    }
    return nil
    return &SendEveningCheckInUseCase{users: u, habits: h, notifier: n, timeProvider: tp}
    users repository.UserRepository
    habits repository.HabitRepository
    notifier port.Notifier
    timeProvider port.TimeProvider
package daily

import (
    "fmt"
    "time"

    "v2/internal/application/port"
    "v2/internal/domain/repository"
    "v2/internal/domain/valueobject"
    pkglog "v2/internal/pkg/log"
    pkger "v2/internal/pkg/errors"
	pkglog "v2/internal/pkg/log"
)

// SendEveningCheckInUseCase отправляет вечером в 20:00 опрос для подтверждения выполнения привычки
type SendEveningCheckInUseCase struct {
	users        repository.UserRepository
	habits       repository.HabitRepository
	notifier     port.Notifier
	timeProvider port.TimeProvider
}

func NewSendEveningCheckInUseCase(u repository.UserRepository, h repository.HabitRepository, n port.Notifier, tp port.TimeProvider) *SendEveningCheckInUseCase {
	return &SendEveningCheckInUseCase{users: u, habits: h, notifier: n, timeProvider: tp}
}

// Execute отправляет вечерние чек-ины всем пользователям
func (uc *SendEveningCheckInUseCase) Execute() error {
	now := uc.timeProvider.NowUTC()
	users, err := uc.users.ListAll()
	if err != nil {
		return err
	}
	for _, user := range users {
		hs, err := uc.habits.ListByUser(user.UserID(), false)
		if err != nil {
			pkglog.L.Errorf("failed to list habits for user %d: %v", user.UserID(), err)
			continue
		}
		loc, err := time.LoadLocation(user.Timezone())
		if err != nil {
			loc = time.UTC
		}
		userNow := now.In(loc)
		if userNow.Hour() != 20 {
			continue
		}
		for _, h := range hs {
			// Build callback data to identify habit
			cb := fmt.Sprintf("checkin:%s", string(h.ID()))
			msg := fmt.Sprintf("Выполнил ли ты сегодня привычку: %s?", h.Title())
			if err := uc.notifier.SendEveningCheckIn(user.TelegramID(), msg, cb); err != nil {
				pkglog.L.Errorf("failed to send evening checkin to %d: %v", user.TelegramID(), err)
			}
			// Создаём запись pending checkin с dueAt = now + 12 часов
			// Если пользователь не ответит до этого времени — жизнь сгорит
			dueAt := now.Add(12 * time.Hour)
			if err := uc.habits.CreatePendingCheckin(h.ID(), user.UserID(), dueAt); err != nil {
				pkglog.L.Errorf("failed to create pending checkin for habit %s: %v", h.ID(), err)
			}
		}
	}
	return nil
}

// HandleCheckInResponse должен вызываться из delivery при нажатии кнопки. Ответ либо "yes" либо "no".
func (uc *SendEveningCheckInUseCase) HandleCheckInResponse(habitID valueobject.HabitID, userTelegramID int64, answer string) error {
	h, err := uc.habits.GetByID(habitID)
	if err != nil {
		pkglog.L.Errorf("habit get by id failed %s: %v", habitID, err)
		return pkger.NewNotFound("habit %s not found", habitID)
	}
	now := uc.timeProvider.NowUTC()

	// Удаляем pending checkin (пользователь ответил)
	_ = uc.habits.DeletePendingCheckin(habitID)

	if answer == "yes" {
		// отмечаем выполнение
		h.MarkCompleted(now)
		if err := uc.habits.AppendHistory(habitID, now); err != nil {
			pkglog.L.Errorf("append history failed for %s: %v", habitID, err)
			return pkger.NewRepository("append history failed: %v", err)
		}
		return uc.habits.Update(h)
	}
	// если ответ "no" или любой другой — сгорает жизнь
	burned := h.BurnLife(now)
	if !burned {
		// если жизней не осталось, ничего не делаем
		if err := uc.habits.Update(h); err != nil {
			pkglog.L.Errorf("failed to update habit %s: %v", habitID, err)
			return pkger.NewRepository("update failed: %v", err)
		}
		return nil
	}
	if err := uc.habits.Update(h); err != nil {
		pkglog.L.Errorf("failed to update habit after burn %s: %v", habitID, err)
		return pkger.NewRepository("update failed: %v", err)
	}
	// возможно, отправить уведомление пользователю об утрате жизни
	if burned {
		note := fmt.Sprintf("У вас сгорела жизнь у привычки %s. Осталось %d/2", h.Title(), h.Lives().Count)
		// best-effort notify
		if err := uc.notifier.SendMorning(userTelegramID, note); err != nil {
			pkglog.L.Warnf("failed to notify user %d about burned life: %v", userTelegramID, err)
		}
	}
	return nil
}
