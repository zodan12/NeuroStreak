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
}

func NewCallbackHandler(bot *tgbotapi.BotAPI, eveningUsecase *daily.SendEveningCheckInUseCase) *CallbackHandler {
	return &CallbackHandler{
		bot:            bot,
		eveningUsecase: eveningUsecase,
	}
}

// HandleCallback обрабатывает callback_query от Telegram
// Expected format: "checkin:HABIT_ID:yes" или "checkin:HABIT_ID:no"
func (h *CallbackHandler) HandleCallback(query *tgbotapi.CallbackQuery) error {
	data := query.Data
	pkglog.L.Debugf("Processing callback from user %d: %s", query.From.ID, data)

	parts := strings.Split(data, ":")
	if len(parts) < 3 || parts[0] != "checkin" {
		pkglog.L.Warnf("invalid callback format: %s", data)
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
		// Отправляем уведомление об ошибке пользователю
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
