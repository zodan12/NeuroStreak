package telegram

import (
	tgbotapi "github.com/go-telegram-bot-api/telegram-bot-api/v5"
	"v2/internal/application/port"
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

func (t *TelegramNotifier) SendMorning(userTelegramID int64, message string) error {
	msg := tgbotapi.NewMessage(userTelegramID, message)
	_, err := t.bot.Send(msg)
	if err != nil {
		pkglog.L.Errorf("failed to send morning message to %d: %v", userTelegramID, err)
		return pkger.NewRepository("send morning failed: %v", err)
	}
	return nil
}

func (t *TelegramNotifier) SendEveningCheckIn(userTelegramID int64, message string, callbackData string) error {
	msg := tgbotapi.NewMessage(userTelegramID, message)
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

func (t *TelegramNotifier) NotifyWithButtons(userTelegramID int64, message string, buttons [][]port.Button) error {
	msg := tgbotapi.NewMessage(userTelegramID, message)

	if len(buttons) > 0 {
		rows := make([][]tgbotapi.InlineKeyboardButton, 0, len(buttons))
		for _, row := range buttons {
			btnRow := make([]tgbotapi.InlineKeyboardButton, 0, len(row))
			for _, b := range row {
				btnRow = append(btnRow, tgbotapi.NewInlineKeyboardButtonData(b.Text, b.Callback))
			}
			rows = append(rows, btnRow)
		}
		msg.ReplyMarkup = tgbotapi.NewInlineKeyboardMarkup(rows...)
	}

	_, err := t.bot.Send(msg)
	if err != nil {
		pkglog.L.Errorf("failed to send message with buttons to %d: %v", userTelegramID, err)
		return pkger.NewRepository("send with buttons failed: %v", err)
	}
	return nil
}
