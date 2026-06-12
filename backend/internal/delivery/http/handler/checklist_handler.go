package handler

import (
	"encoding/json"
	"net/http"

	"v2/internal/application/dto"
	"v2/internal/application/usecase/miniapp"
	"v2/internal/delivery/http/middleware"
)

type ChecklistHandler struct {
	svc *miniapp.ChecklistService
}

func NewChecklistHandler(svc *miniapp.ChecklistService) *ChecklistHandler {
	return &ChecklistHandler{svc: svc}
}

func (h *ChecklistHandler) Today(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}
	resp, err := h.svc.GetToday(tg.ID)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, resp)
}

func (h *ChecklistHandler) SaveToday(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	var req dto.SaveChecklistRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
		return
	}

	resp, err := h.svc.SaveToday(tg.ID, req)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, resp)
}
