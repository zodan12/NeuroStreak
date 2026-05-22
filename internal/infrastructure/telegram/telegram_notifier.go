package telegram

import (
	tgbotapi "github.com/go-telegram-bot-api/telegram-bot-api/v5"
	pkger "v2/internal/pkg/errors"
	pkglog "v2/internal/pkg/log"
)

// TelegramNotifier реализует port.Notifier используя Telegram Bot API
type TelegramNotifier struct {
	bot *tgbotapi.BotAPI
}

func NewTelegramNotifier(token string) (*TelegramNotifier, error) {
	bot, err := tgbotapi.NewBotAPI(token)
	if err != nil {
		pkglog.L.Errorf("failed to create telegram bot: %v", err)
		return nil, pkger.NewRepository("telegram bot init failed: %v", err)
	}
	bot.Debug = false
	pkglog.L.Infof("Authorized on account %s", bot.Self.UserName)
	return &TelegramNotifier{bot: bot}, nil
}

// SendMorning отправляет утреннее сообщение со статистикой
func (t *TelegramNotifier) SendMorning(userTelegramID int64, message string) error {
	msg := tgbotapi.NewMessage(userTelegramID, message)
	_, err := t.bot.Send(msg)
	if err != nil {
		pkglog.L.Errorf("failed to send morning message to %d: %v", userTelegramID, err)
		return pkger.NewRepository("send morning failed: %v", err)
	}
	return nil
}

// SendEveningCheckIn отправляет вечерний чек-ин с inline-кнопками Да/Нет
func (t *TelegramNotifier) SendEveningCheckIn(userTelegramID int64, message string, callbackData string) error {
	msg := tgbotapi.NewMessage(userTelegramID, message)

	// Создаём inline-кнопки для Да и Нет
	keyboard := tgbotapi.NewInlineKeyboardMarkup(
		tgbotapi.NewInlineKeyboardRow(
			tgbotapi.NewInlineKeyboardButtonData("✅ Да", callbackData+":yes"),
			tgbotapi.NewInlineKeyboardButtonData("❌ Нет", callbackData+":no"),
		),
	)
	msg.ReplyMarkup = keyboard

	_, err := t.bot.Send(msg)
	if err != nil {
		pkglog.L.Errorf("failed to send evening checkin to %d: %v", userTelegramID, err)
		return pkger.NewRepository("send evening checkin failed: %v", err)
	}
	return nil
}
