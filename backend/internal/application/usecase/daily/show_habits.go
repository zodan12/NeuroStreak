package daily

import (
	"fmt"
	"time"

	"v2/internal/application/port"
	"v2/internal/domain/entity"
	"v2/internal/domain/repository"
	"v2/internal/domain/valueobject"
	pkglog "v2/internal/pkg/log"
)

// ShowHabitsUseCase отправляет пользователю список доступных привычек для добавления
type ShowHabitsUseCase struct {
	userRepo   repository.UserRepository
	habitRepo  repository.HabitRepository
	notifier   port.Notifier
}

func NewShowHabitsUseCase(
	userRepo repository.UserRepository,
	habitRepo repository.HabitRepository,
	notifier port.Notifier,
) *ShowHabitsUseCase {
	return &ShowHabitsUseCase{
		userRepo:  userRepo,
		habitRepo: habitRepo,
		notifier:  notifier,
	}
}

// DefaultHabits список доступных привычек для выбора
var DefaultHabits = []struct {
	ID    string
	Title string
}{
	{ID: "resistance", Title: "💪 Силовые тренировки / Resistance training (3–5 раз в неделю)"},
	{ID: "steps", Title: "👟 8–10 тыс. шагов в день + прогулки после еды"},
	{ID: "zone2cardio", Title: "🚴 Зона 2 кардио (спокойный бег/велосипед)"},
	{ID: "nosugar", Title: "🍎 Отказ от сахара / ультра-обработанных продуктов"},
	{ID: "protein", Title: "🥚 Высокобелковое питание (protein optimization)"},
}

// Execute отправляет пользователю список привычек
func (uc *ShowHabitsUseCase) Execute(telegramID int64) error {
	// Проверяем, существует ли пользователь
	_, err := uc.userRepo.GetByTelegramID(telegramID)
	if err != nil {
		pkglog.L.Errorf("failed to get user: %v", err)
		return err
	}

	// Если пользователя нет, создаём нового
	user, err := uc.userRepo.GetByTelegramID(telegramID)
	if user == nil {
		pkglog.L.Debugf("user not found, creating new user")
		// Создаём нового пользователя с дефолтным timezone
		user = entity.NewUser(telegramID, "Europe/Moscow")
		if err := uc.userRepo.Save(user); err != nil {
			pkglog.L.Errorf("failed to save new user: %v", err)
			return err
		}
	}

	// Отправляем сообщение с привычками
	message := "👋 Добро пожаловать! Выбери привычку для добавления:\n\n"
	for _, habit := range DefaultHabits {
		message += fmt.Sprintf("• %s\n", habit.Title)
	}

	if err := uc.notifier.NotifyWithButtons(telegramID, message, createHabitButtons()); err != nil {
		pkglog.L.Errorf("failed to send habits message: %v", err)
		return err
	}

	return nil
}

// createHabitButtons создаёт inline кнопки для выбора привычек
func createHabitButtons() [][]port.Button {
	buttons := make([][]port.Button, 0)
	for _, habit := range DefaultHabits {
		buttons = append(buttons, []port.Button{
			{
				Text: habit.Title,
				Callback: fmt.Sprintf("habit:%s", habit.ID),
			},
		})
	}
	return buttons
}

// AddUserHabit добавляет привычку пользователю
func (uc *ShowHabitsUseCase) AddUserHabit(telegramID int64, habitID string) error {
	// Получаем актуальные данные пользователя из БД
	user, err := uc.userRepo.GetByTelegramID(telegramID)
	if err != nil {
		pkglog.L.Errorf("failed to get user: %v", err)
		return err
	}

	// Если пользователя нет, создаём нового
	if user == nil {
		pkglog.L.Debugf("user not found, creating new user: %d", telegramID)
		user = entity.NewUser(telegramID, "Europe/Moscow")
		if err := uc.userRepo.Save(user); err != nil {
			pkglog.L.Errorf("failed to save new user: %v", err)
			return err
		}
	}

	// Получаем название привычки
	habitTitle := ""
	for _, h := range DefaultHabits {
		if h.ID == habitID {
			habitTitle = h.Title
			break
		}
	}

	if habitTitle == "" {
		pkglog.L.Warnf("unknown habit id: %s", habitID)
		return fmt.Errorf("unknown habit: %s", habitID)
	}

	// Создаём привычку в БД
	habit, err := entity.NewHabit(user.ID(), habitTitle, 66, valueobject.DefaultRecurrence(), valueobject.DefaultWidgetConfig(), time.Now())
	if err != nil {
		pkglog.L.Errorf("failed to create habit: %v", err)
		return err
	}

	if err := uc.habitRepo.Create(habit); err != nil {
		pkglog.L.Errorf("failed to save habit: %v", err)
		return err
	}

	pkglog.L.Infof("added habit %s for user %d", habitTitle, telegramID)
	return nil
}





