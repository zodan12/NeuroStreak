package telegram

import (
	"strings"

	tgbotapi "github.com/go-telegram-bot-api/telegram-bot-api/v5"
	"v2/internal/application/usecase/daily"
	"v2/internal/domain/valueobject"
	pkger "v2/internal/pkg/errors"
	pkglog "v2/internal/pkg/log"
)

// CallbackHandler обрабатывает callback'и от inline-кнопок Telegram
type CallbackHandler struct {
	bot            *tgbotapi.BotAPI
	eveningUsecase *daily.SendEveningCheckInUseCase
	habitsUsecase  *daily.ShowHabitsUseCase
}

func NewCallbackHandler(
	bot *tgbotapi.BotAPI,
	eveningUsecase *daily.SendEveningCheckInUseCase,
	habitsUsecase *daily.ShowHabitsUseCase,
) *CallbackHandler {
	return &CallbackHandler{
		bot:            bot,
		eveningUsecase: eveningUsecase,
		habitsUsecase:  habitsUsecase,
	}
}

// HandleStartCommand обрабатывает команду /start
func (h *CallbackHandler) HandleStartCommand(userTelegramID int64) error {
	pkglog.L.Debugf("Processing /start command from user %d", userTelegramID)
	
	err := h.habitsUsecase.Execute(userTelegramID)
	if err != nil {
		pkglog.L.Errorf("failed to show habits: %v", err)
		return err
	}
	
	return nil
}

// HandleCallback обрабатывает callback_query от Telegram
// Поддерживаемые форматы:
// - "checkin:HABIT_ID:yes" или "checkin:HABIT_ID:no"
// - "habit:HABIT_NAME"
func (h *CallbackHandler) HandleCallback(query *tgbotapi.CallbackQuery) error {
	data := query.Data
	pkglog.L.Debugf("Processing callback from user %d: %s", query.From.ID, data)

	// Проверяем тип callback'а
	if strings.HasPrefix(data, "habit:") {
		return h.handleHabitSelection(query)
	} else if strings.HasPrefix(data, "checkin:") {
		return h.handleCheckInResponse(query)
	}

	pkglog.L.Warnf("unknown callback format: %s", data)
	return pkger.NewValidation("unknown callback format")
}

// handleHabitSelection обрабатывает выбор привычки
func (h *CallbackHandler) handleHabitSelection(query *tgbotapi.CallbackQuery) error {
	habitID := strings.TrimPrefix(query.Data, "habit:")
	
	err := h.habitsUsecase.AddUserHabit(query.From.ID, habitID)
	if err != nil {
		pkglog.L.Errorf("failed to add habit: %v", err)
		msg := tgbotapi.NewMessage(query.From.ID, "❌ Ошибка при добавлении привычки. Попробуйте позже.")
		_, _ = h.bot.Send(msg)
		return err
	}

	// Отправляем уведомление об успехе
	msg := tgbotapi.NewMessage(query.From.ID, "✅ Привычка успешно добавлена!")
	_, _ = h.bot.Send(msg)

	// Подтверждаем обработку callback'а
	callback := tgbotapi.NewCallback(query.ID, "✅ Привычка добавлена!")
	_, err = h.bot.Request(callback)
	if err != nil {
		pkglog.L.Warnf("failed to answer callback query: %v", err)
	}

	return nil
}

// handleCheckInResponse обрабатывает ответ на вечерний чек-ин
func (h *CallbackHandler) handleCheckInResponse(query *tgbotapi.CallbackQuery) error {
	parts := strings.Split(query.Data, ":")
	if len(parts) < 3 {
		pkglog.L.Warnf("invalid checkin callback format: %s", query.Data)
		return pkger.NewValidation("invalid callback format")
	}

	habitID := valueobject.HabitID(parts[1])
	answer := parts[2] // "yes" или "no"

	if answer != "yes" && answer != "no" {
		pkglog.L.Warnf("invalid answer in callback: %s", answer)
		return pkger.NewValidation("invalid answer")
	}

	err := h.eveningUsecase.HandleCheckInResponse(habitID, query.From.ID, answer)
	if err != nil {
		pkglog.L.Errorf("failed to handle checkin response: %v", err)
		msg := tgbotapi.NewMessage(query.From.ID, "❌ Произошла ошибка при обработке ответа. Попробуйте позже.")
		_, _ = h.bot.Send(msg)
		return err
	}

	// Подтверждаем обработку callback'а
	callback := tgbotapi.NewCallback(query.ID, "✅ Ответ сохранён!")
	_, err = h.bot.Request(callback)
	if err != nil {
		pkglog.L.Warnf("failed to answer callback query: %v", err)
	}

	return nil
}
