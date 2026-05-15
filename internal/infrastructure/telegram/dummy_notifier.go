package telegram

import (
    pkglog "v2/internal/pkg/log"
)

type DummyNotifier struct{}

func (d *DummyNotifier) SendMorning(userTelegramID int64, message string) error {
    pkglog.L.Infof("[DummyNotifier] Morning to %d: %s", userTelegramID, message)
    return nil
}

func (d *DummyNotifier) SendEveningCheckIn(userTelegramID int64, message string, callbackData string) error {
    pkglog.L.Infof("[DummyNotifier] Evening checkin to %d: %s (cb=%s)", userTelegramID, message, callbackData)
    return nil
}

