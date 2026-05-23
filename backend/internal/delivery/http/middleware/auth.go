package middleware

import (
	"context"
	"net/http"
	"strings"

	"v2/internal/infrastructure/config"
	telegramauth "v2/internal/infrastructure/telegram"
)

type contextKey string

const TelegramUserKey contextKey = "telegram_user"

// TelegramAuth проверяет initData или dev-режим.
func TelegramAuth(cfg *config.Config) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			initData := r.Header.Get("X-Telegram-Init-Data")
			if initData == "" {
				auth := r.Header.Get("Authorization")
				if strings.HasPrefix(auth, "tma ") {
					initData = strings.TrimPrefix(auth, "tma ")
				}
			}

			if initData == "" && cfg.DevSkipTelegramAuth {
				u := &telegramauth.WebAppUser{ID: cfg.DevTelegramID, FirstName: "Dev"}
				ctx := context.WithValue(r.Context(), TelegramUserKey, u)
				next.ServeHTTP(w, r.WithContext(ctx))
				return
			}

			if initData == "" {
				http.Error(w, `{"error":"unauthorized"}`, http.StatusUnauthorized)
				return
			}

			user, err := telegramauth.ValidateInitData(initData, cfg.TelegramToken)
			if err != nil && cfg.DevSkipTelegramAuth {
				user = &telegramauth.WebAppUser{ID: cfg.DevTelegramID, FirstName: "Dev"}
			} else if err != nil {
				http.Error(w, `{"error":"invalid telegram auth"}`, http.StatusUnauthorized)
				return
			}

			ctx := context.WithValue(r.Context(), TelegramUserKey, user)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

func UserFromContext(ctx context.Context) *telegramauth.WebAppUser {
	u, _ := ctx.Value(TelegramUserKey).(*telegramauth.WebAppUser)
	return u
}
