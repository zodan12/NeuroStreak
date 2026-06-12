package httpdelivery

import (
	"fmt"
	"net/http"

	"v2/internal/application/port"
	"v2/internal/application/usecase/miniapp"
	"v2/internal/delivery/http/handler"
	"v2/internal/delivery/http/middleware"
	"v2/internal/domain/repository"
	"v2/internal/infrastructure/config"
	pkglog "v2/internal/pkg/log"
)

// Server — HTTP API для Telegram Mini App.
type Server struct {
	cfg    *config.Config
	server *http.Server
}

func NewServer(
	cfg *config.Config,
	users repository.UserRepository,
	habits repository.HabitRepository,
	productivity repository.ProductivityRepository,
	tp port.TimeProvider,
) *Server {
	userSvc := miniapp.NewUserService(users)
	habitSvc := miniapp.NewHabitsService(users, habits)
	prodSvc := miniapp.NewProductivityService(users, productivity, tp)

	checklistSvc := miniapp.NewChecklistService(users, habits, productivity, tp)

	userH := handler.NewUserHandler(userSvc)
	habitH := handler.NewHabitHandler(habitSvc)
	prodH := handler.NewProductivityHandler(prodSvc)
	checklistH := handler.NewChecklistHandler(checklistSvc)

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok"))
	})

	api := http.NewServeMux()
	api.HandleFunc("POST /api/v1/users/sync", userH.Sync)
	api.HandleFunc("GET /api/v1/users/me", userH.Me)
	api.HandleFunc("GET /api/v1/habits", habitH.List)
	api.HandleFunc("GET /api/v1/habits/presets", habitH.Presets)
	api.HandleFunc("GET /api/v1/habits/life-alerts", habitH.LifeAlerts)
	api.HandleFunc("POST /api/v1/habits/life-alerts/dismiss", habitH.DismissLifeAlerts)
	api.HandleFunc("GET /api/v1/habits/{id}", habitH.Get)
	api.HandleFunc("POST /api/v1/habits", habitH.Create)
	api.HandleFunc("PUT /api/v1/habits/{id}", habitH.Update)
	api.HandleFunc("PATCH /api/v1/habits/{id}/widget/today", habitH.UpdateWidgetProgress)
	api.HandleFunc("DELETE /api/v1/habits/{id}", habitH.Delete)
	api.HandleFunc("GET /api/v1/productivity/months", prodH.Months)
	api.HandleFunc("GET /api/v1/productivity/stats", prodH.Stats)
	api.HandleFunc("POST /api/v1/productivity/today", prodH.SaveToday)
	api.HandleFunc("GET /api/v1/checklist/today", checklistH.Today)
	api.HandleFunc("POST /api/v1/checklist/today", checklistH.SaveToday)

	protected := middleware.TelegramAuth(cfg)(api)
	mux.Handle("/api/", protected)

	var h http.Handler = mux
	h = middleware.CORS(cfg.WebAppOrigins)(h)

	addr := fmt.Sprintf(":%s", cfg.HTTPPort)
	return &Server{
		cfg: cfg,
		server: &http.Server{
			Addr:    addr,
			Handler: h,
		},
	}
}

func (s *Server) Start() {
	go func() {
		pkglog.L.Infof("HTTP API listening on %s", s.server.Addr)
		if err := s.server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			pkglog.L.Errorf("http server error: %v", err)
		}
	}()
}
