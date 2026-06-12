package handler

import (
	"encoding/json"
	"net/http"

	"v2/internal/application/dto"
	"v2/internal/application/usecase/miniapp"
	"v2/internal/delivery/http/middleware"
)

type HabitHandler struct {
	habits *miniapp.HabitsService
}

func NewHabitHandler(habits *miniapp.HabitsService) *HabitHandler {
	return &HabitHandler{habits: habits}
}

func (h *HabitHandler) List(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	list, err := h.habits.List(tg.ID)
	if err != nil {
		writeError(w, err)
		return
	}
	if list == nil {
		list = []dto.HabitResponse{}
	}
	writeJSON(w, http.StatusOK, list)
}

func (h *HabitHandler) Presets(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, miniapp.PopularHabits)
}

func (h *HabitHandler) Get(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	habit, err := h.habits.Get(tg.ID, r.PathValue("id"))
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, habit)
}

func (h *HabitHandler) Create(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	var req dto.CreateHabitRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
		return
	}

	habit, err := h.habits.Create(tg.ID, req)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusCreated, habit)
}

func (h *HabitHandler) Update(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	id := r.PathValue("id")
	var req dto.UpdateHabitRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
		return
	}

	habit, err := h.habits.Update(tg.ID, id, req)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, habit)
}

func (h *HabitHandler) Delete(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	id := r.PathValue("id")
	if err := h.habits.Delete(tg.ID, id); err != nil {
		writeError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *HabitHandler) LifeAlerts(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}
	alerts, err := h.habits.LifeAlerts(tg.ID)
	if err != nil {
		writeError(w, err)
		return
	}
	if alerts == nil {
		alerts = []dto.LifeAlertResponse{}
	}
	writeJSON(w, http.StatusOK, alerts)
}

func (h *HabitHandler) DismissLifeAlerts(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}
	var req dto.DismissLifeAlertsRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
		return
	}
	if err := h.habits.DismissLifeAlerts(tg.ID, req.IDs); err != nil {
		writeError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *HabitHandler) UpdateWidgetProgress(w http.ResponseWriter, r *http.Request) {
	tg := middleware.UserFromContext(r.Context())
	if tg == nil {
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}
	id := r.PathValue("id")
	var req dto.UpdateHabitWidgetProgressRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
		return
	}
	habit, err := h.habits.UpdateWidgetProgress(tg.ID, id, req)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, habit)
}
