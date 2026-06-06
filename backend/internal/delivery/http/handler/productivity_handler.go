package handler

import (
	"encoding/json"
	"net/http"
	"strconv"

	"v2/internal/application/dto"
	"v2/internal/application/usecase/miniapp"
	"v2/internal/delivery/http/middleware"
)

type ProductivityHandler struct {
	svc *miniapp.ProductivityService
}

func NewProductivityHandler(svc *miniapp.ProductivityService) *ProductivityHandler {
	return &ProductivityHandler{svc: svc}
}

func (h *ProductivityHandler) Months(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}
	resp, err := h.svc.ListMonths(tg.ID)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, resp)
}

func (h *ProductivityHandler) Stats(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	period := dto.ProductivityPeriod(r.URL.Query().Get("period"))
	year, _ := strconv.Atoi(r.URL.Query().Get("year"))
	month, _ := strconv.Atoi(r.URL.Query().Get("month"))
	weekOffset, _ := strconv.Atoi(r.URL.Query().Get("week_offset"))

	resp, err := h.svc.GetStats(tg.ID, period, year, month, weekOffset)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, resp)
}

func (h *ProductivityHandler) SaveToday(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	var req dto.SaveProductivityRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
		return
	}

	resp, err := h.svc.SaveToday(tg.ID, req.Score)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, resp)
}
