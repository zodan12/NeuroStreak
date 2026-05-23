package port

import "time"

// Button представляет inline кнопку
type Button struct {
	Text     string
	Callback string
}

// Notifier отправляет сообщения пользователю (Telegram)
type Notifier interface {
	SendMorning(userTelegramID int64, message string) error
	SendEveningCheckIn(userTelegramID int64, message string, callbackData string) error
	NotifyWithButtons(userTelegramID int64, message string, buttons [][]Button) error
}

// TimeProvider возвращает текущее время в UTC
type TimeProvider interface {
	NowUTC() time.Time
}
