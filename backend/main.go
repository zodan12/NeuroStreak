package main

import (
	"os"
	"os/signal"
	"syscall"

	tgbotapi "github.com/go-telegram-bot-api/telegram-bot-api/v5"
	"github.com/robfig/cron/v3"
	"v2/internal/application/port"
	"v2/internal/application/usecase/daily"
	httpdelivery "v2/internal/delivery/http"
	"v2/internal/delivery/telegram"
	"v2/internal/domain/repository"
	"v2/internal/infrastructure/config"
	dbinfra "v2/internal/infrastructure/database"
	telegraminfra "v2/internal/infrastructure/telegram"
	timeinfra "v2/internal/infrastructure/time"
	pkglog "v2/internal/pkg/log"
	"v2/internal/repository/memory"
)

func main() {
	pkglog.L.Info("Lumora backend - starting")

	// Загружаем конфиг из переменных окружения
	cfg := config.LoadFromEnv()
	// Инициализируем репозитории
	var userRepo repository.UserRepository
	var habitRepo repository.HabitRepository
	var productivityRepo repository.ProductivityRepository
	var notifier port.Notifier
	var telegramBot *tgbotapi.BotAPI

	// Проверяем, нужна ли БД или использовать in-memory
	useDB := cfg.DBHost != "" && cfg.TelegramToken != ""

	if useDB {
		db, err := dbinfra.NewPostgresDB(cfg.DBHost, cfg.DBPort, cfg.DBUser, cfg.DBPassword, cfg.DBName)
		if err != nil {
			pkglog.L.Infof("failed to connect to DB, using in-memory: %v", err)
			userRepo = memory.NewInMemoryUserRepo()
			habitRepo = memory.NewInMemoryHabitRepo()
			productivityRepo = memory.NewInMemoryProductivityRepo()
		} else {
			if err := dbinfra.RunMigrations(db); err != nil {
				pkglog.L.Errorf("database migrations failed: %v", err)
				return
			}
			pkglog.L.Info("Database migrations applied")
			userRepo = dbinfra.NewPostgresUserRepository(db)
			habitRepo = dbinfra.NewPostgresHabitRepository(db)
			productivityRepo = dbinfra.NewPostgresProductivityRepository(db)
			defer db.Close()
		}
	} else {
		pkglog.L.Info("Using in-memory repositories")
		userRepo = memory.NewInMemoryUserRepo()
		habitRepo = memory.NewInMemoryHabitRepo()
		productivityRepo = memory.NewInMemoryProductivityRepo()
	}

	// Инициализируем notifier
	if cfg.TelegramToken != "" {
		tn, err := telegraminfra.NewTelegramNotifier(cfg.TelegramToken)
		if err != nil {
			pkglog.L.Errorf("failed to create telegram notifier: %v", err)
			return
		}
		notifier = tn
		// Получаем bot для обработки callback'ов
		if bot, err := tgbotapi.NewBotAPI(cfg.TelegramToken); err == nil {
			telegramBot = bot
		}
	} else {
		pkglog.L.Info("No telegram token provided, using dummy notifier")
		notifier = &telegraminfra.DummyNotifier{}
	}

	tp := &timeinfra.RealTimeProvider{}

	// Инициализируем use cases
	morning := daily.NewSendMorningStatsUseCase(userRepo, habitRepo, notifier, tp, "🌟 Держи мотивацию сегодня!")
	evening := daily.NewSendEveningCheckInUseCase(userRepo, habitRepo, notifier, tp)
	pendingProcessor := daily.NewProcessPendingCheckinsUseCase(habitRepo, notifier, tp)
	missedHabits := daily.NewProcessMissedHabitsUseCase(userRepo, habitRepo, tp)
	showHabits := daily.NewShowHabitsUseCase(userRepo, habitRepo, notifier)

	// Инициализируем cron scheduler
	c := cron.New(cron.WithSeconds())

	// Запуск каждую минуту — usecases сами проверяют локальное время пользователя
	_, _ = c.AddFunc("@every 1m", func() {
		if err := morning.Execute(); err != nil {
			pkglog.L.Errorf("morning usecase error: %v", err)
		}
	})
	_, _ = c.AddFunc("@every 1m", func() {
		if err := evening.Execute(); err != nil {
			pkglog.L.Errorf("evening usecase error: %v", err)
		}
	})
	_, _ = c.AddFunc("@every 1m", func() {
		if err := pendingProcessor.Execute(); err != nil {
			pkglog.L.Errorf("pending processor error: %v", err)
		}
	})
	_, _ = c.AddFunc("@every 1m", func() {
		if err := missedHabits.Execute(); err != nil {
			pkglog.L.Errorf("missed habits processor error: %v", err)
		}
	})

	c.Start()
	pkglog.L.Info("Cron scheduler started")

	httpServer := httpdelivery.NewServer(cfg, userRepo, habitRepo, productivityRepo, tp)
	httpServer.Start()

	// Если включена поддержка Telegram, запускаем обработчик updates
	if telegramBot != nil {
		callbackHandler := telegram.NewCallbackHandler(telegramBot, evening)
		go startTelegramListener(telegramBot, callbackHandler, showHabits)
		pkglog.L.Info("Telegram listener started")
	}

	// Graceful shutdown
	sigChan := make(chan os.Signal, 1)
	signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)
	<-sigChan

	pkglog.L.Info("Shutting down...")
	c.Stop()
}

// startTelegramListener слушает обновления от Telegram и обрабатывает callback'и и команды
func startTelegramListener(bot *tgbotapi.BotAPI, handler *telegram.CallbackHandler, showHabits *daily.ShowHabitsUseCase) {
	u := tgbotapi.NewUpdate(0)
	u.Timeout = 60

	updates := bot.GetUpdatesChan(u)

	for update := range updates {
		// Обработка текстовых сообщений и команд
		if update.Message != nil && update.Message.IsCommand() {
			command := update.Message.Command()
			if command == "start" {
				if err := showHabits.Execute(update.Message.From.ID); err != nil {
					pkglog.L.Errorf("start command error: %v", err)
				}
			}
		}

		// Обработка callback'ов
		if update.CallbackQuery != nil {
			if err := handler.HandleCallback(update.CallbackQuery); err != nil {
				pkglog.L.Errorf("callback handler error: %v", err)
			}
		}
	}
}
