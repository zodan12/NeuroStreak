package telegram

import (
	"v2/internal/application/port"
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

func (d *DummyNotifier) NotifyWithButtons(userTelegramID int64, message string, buttons [][]port.Button) error {
	pkglog.L.Infof("[DummyNotifier] Notify with buttons to %d: %s (buttons count: %d)", userTelegramID, message, len(buttons))
	for i, row := range buttons {
		for j, btn := range row {
			pkglog.L.Infof("  [%d][%d] %s -> %s", i, j, btn.Text, btn.Callback)
		}
	}
	return nil
}

