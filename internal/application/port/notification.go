package port

import "time"

// Notifier отправляет сообщения пользователю (Telegram)
type Notifier interface {
    SendMorning(userTelegramID int64, message string) error
    SendEveningCheckIn(userTelegramID int64, message string, callbackData string) error
}

// TimeProvider возвращает текущее время в UTC
type TimeProvider interface {
    NowUTC() time.Time
}

