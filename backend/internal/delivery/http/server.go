package httpdelivery

import (
	"fmt"
	"net/http"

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

func NewServer(cfg *config.Config, users repository.UserRepository, habits repository.HabitRepository) *Server {
	userSvc := miniapp.NewUserService(users)
	habitSvc := miniapp.NewHabitsService(users, habits)

	userH := handler.NewUserHandler(userSvc)
	habitH := handler.NewHabitHandler(habitSvc)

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
	api.HandleFunc("POST /api/v1/habits", habitH.Create)
	api.HandleFunc("PUT /api/v1/habits/{id}", habitH.Update)
	api.HandleFunc("DELETE /api/v1/habits/{id}", habitH.Delete)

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
