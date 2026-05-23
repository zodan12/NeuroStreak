package handler

import (
	"encoding/json"
	"net/http"

	"v2/internal/application/dto"
	"v2/internal/application/usecase/miniapp"
	"v2/internal/delivery/http/middleware"
	telegramauth "v2/internal/infrastructure/telegram"
)

type UserHandler struct {
	users *miniapp.UserService
}

func NewUserHandler(users *miniapp.UserService) *UserHandler {
	return &UserHandler{users: users}
}

func (h *UserHandler) Sync(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	var req dto.SyncUserRequest
	if r.Body != nil && r.ContentLength > 0 {
		_ = json.NewDecoder(r.Body).Decode(&req)
	}

	resp, err := h.users.Sync(telegramauthToMiniapp(tg), req.Timezone)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, resp)
}

func (h *UserHandler) Me(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	resp, err := h.users.Get(tg.ID)
	if err != nil {
		// если пользователя ещё нет — создаём при первом запросе
		resp, err = h.users.Sync(telegramauthToMiniapp(tg), "")
	}
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, resp)
}

func telegramauthToMiniapp(u *telegramauth.WebAppUser) miniapp.TelegramUser {
	return miniapp.TelegramUser{
		ID:        u.ID,
		FirstName: u.FirstName,
		LastName:  u.LastName,
		Username:  u.Username,
		PhotoURL:  u.PhotoURL,
	}
}
