# Руководство по тестированию Habit Bot Backend

## Локальное тестирование (без БД и Telegram)

### 1. Запуск с in-memory репозиториями

```bash
go run main.go
```

Приложение выведет в логи:
```
INFO: Habit bot backend - starting
INFO: Using in-memory repositories
INFO: No telegram token provided, using dummy notifier
INFO: Cron scheduler started
```

### 2. Модификация main.go для ручного теста

Создайте файл `test_main.go`:

```go
package main

import (
	"fmt"
	"time"

	"v2/internal/application/usecase/daily"
	"v2/internal/infrastructure/telegram"
	timeinfra "v2/internal/infrastructure/time"
	pkglog "v2/internal/pkg/log"
	"v2/internal/repository/memory"
)

func TestLocalDemo() {
	// Инициализируем репозитории
	userRepo := memory.NewInMemoryUserRepo()
	habitRepo := memory.NewInMemoryHabitRepo()
	notifier := &telegram.DummyNotifier{}
	tp := &timeinfra.RealTimeProvider{}

	// Создаём пользователя
	user := userRepo.CreateDemoUser("Europe/Moscow")
	pkglog.L.Infof("Created user: ID=%d, TelegramID=%d, Timezone=%s", user.ID, user.TelegramID, user.Timezone)

	// Создаём привычку
	h, _ := habitRepo.CreateDemoHabit(user.ID, "30 отжиманий", time.Now())
	pkglog.L.Infof("Created habit: ID=%s, Title=%s, Lives=%d", h.ID, h.Title, h.Lives.Count)

	// Тестируем use case'ы
	morning := daily.NewSendMorningStatsUseCase(userRepo, habitRepo, notifier, tp, "🌟 Держи мотивацию!")
	evening := daily.NewSendEveningCheckInUseCase(userRepo, habitRepo, notifier, tp)

	pkglog.L.Info("--- Testing SendMorningStatsUseCase ---")
	_ = morning.Execute()

	pkglog.L.Info("--- Testing SendEveningCheckInUseCase ---")
	_ = evening.Execute()

	// Тестируем обработку callback'а (пользователь ответил "да")
	pkglog.L.Info("--- User responded YES ---")
	_ = evening.HandleCheckInResponse(h.ID, user.TelegramID, "yes")

	// Проверяем обновлённую привычку
	updatedHabit, _ := habitRepo.GetByID(h.ID)
	pkglog.L.Infof("Updated habit - Days: %d, Lives: %d, LastCompleted: %v",
		updatedHabit.DaysPassed(time.Now()),
		updatedHabit.Lives.Count,
		updatedHabit.LastCompletionDate)
}
```

Запуск:
```bash
go run main.go test_main.go -test
```

## Тестирование с PostgreSQL

### 1. Подготовка БД

```bash
# Создаём БД
createdb habits_bot

# Запускаем миграции
go run github.com/pressly/goose/v3/cmd/goose@latest \
    -dir migrations \
    postgres "host=localhost port=5432 user=postgres password=postgres dbname=habits_bot sslmode=disable" \
    up

# Проверяем миграции
go run github.com/pressly/goose/v3/cmd/goose@latest \
    -dir migrations \
    postgres "host=localhost port=5432 user=postgres password=postgres dbname=habits_bot sslmode=disable" \
    status
```

### 2. Установка переменных окружения

**Linux/Mac:**
```bash
export TELEGRAM_BOT_TOKEN=your-token-here
export DB_HOST=localhost
export DB_PORT=5432
export DB_USER=postgres
export DB_PASSWORD=postgres
export DB_NAME=habits_bot
```

**Windows PowerShell:**
```powershell
$env:TELEGRAM_BOT_TOKEN = "your-token-here"
$env:DB_HOST = "localhost"
$env:DB_PORT = "5432"
$env:DB_USER = "postgres"
$env:DB_PASSWORD = "postgres"
$env:DB_NAME = "habits_bot"
```

### 3. Запуск приложения

```bash
go run main.go
```

### 4. Проверка данных в БД

```bash
# Подключаемся к БД
psql -U postgres -d habits_bot

# Проверяем таблицы
\dt

# Смотрим пользователей
SELECT * FROM users;

# Смотрим привычки
SELECT id, user_id, title, lives, archived FROM habits;

# Смотрим историю
SELECT * FROM habit_history;

# Смотрим ожидающие чек-ины
SELECT habit_id, user_id, sent_at, due_at FROM pending_checkins;
```

## Юнит-тесты

### Тестирование valueobject/Lives

```go
package valueobject

import (
	"testing"
	"time"
)

func TestLivesRestore(t *testing.T) {
	now := time.Now().UTC()
	lives := Lives{Count: 1, LastUpdateDate: now.Add(-15 * 24 * time.Hour)} // 15 дней назад

	// Можно восстановить 15/7 = 2 жизни
	canRestore := lives.CanRestore(now)
	if canRestore != 2 {
		t.Errorf("expected 2 restorations, got %d", canRestore)
	}

	// После восстановления
	restored := lives.Restore(now)
	if restored.Count != 2 { // 1 + 2 > 2, cap to 2
		t.Errorf("expected 2 lives, got %d", restored.Count)
	}
}
```

### Тестирование entity/Habit

```go
package entity

import (
	"testing"
	"time"
)

func TestHabitDaysPassed(t *testing.T) {
	now := time.Now().UTC()
	habit, _ := NewHabit(1, "Test", now)

	days := habit.DaysPassed(now.Add(10 * 24 * time.Hour))
	if days != 10 {
		t.Errorf("expected 10 days, got %d", days)
	}

	// После сжигания всех жизней — дни обнуляются
	habit.Lives.Count = 0
	days = habit.DaysPassed(now.Add(10 * 24 * time.Hour))
	if days != 0 {
		t.Errorf("expected 0 days when lives are 0, got %d", days)
	}
}

func TestHabitBurnLife(t *testing.T) {
	habit, _ := NewHabit(1, "Test", time.Now().UTC())
	
	// Первое сжигание
	burned := habit.BurnLife(time.Now().UTC())
	if !burned || habit.Lives.Count != 1 {
		t.Error("expected 1 life after first burn")
	}

	// Второе сжигание
	burned = habit.BurnLife(time.Now().UTC())
	if !burned || habit.Lives.Count != 0 {
		t.Error("expected 0 lives after second burn")
	}

	// Третье сжигание (нечего сжигать)
	burned = habit.BurnLife(time.Now().UTC())
	if burned {
		t.Error("expected no burn when lives are 0")
	}
}
```

## Тестирование с реальным Telegram Bot

### 1. Регистрация бота

Напишите @BotFather в Telegram:
```
/newbot
```

Получите токен, например: `123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11`

### 2. Установка токена

```bash
export TELEGRAM_BOT_TOKEN=123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11
```

### 3. Запуск приложения

```bash
go run main.go
```

Приложение выведет:
```
INFO: Authorized on account your_bot_name
```

### 4. Тестирование в Telegram

1. Найдите бота в Telegram и нажмите Start
2. Бот начнёт отправлять сообщения в 9:00 и 20:00 (по вашему timezone)
3. Нажимайте кнопки ✅ Да / ❌ Нет в чек-инах

## Отладка

### Включение debug-логирования

```go
import pkglog "v2/internal/pkg/log"

func init() {
    pkglog.SetLevel(logrus.DebugLevel)
}
```

### Логирование SQL-запросов

Для PostgreSQL репозитория добавьте в `habit_repository.go`:

```go
func (r *PostgresHabitRepository) ListByUser(userID int64, includeArchived bool) ([]*entity.Habit, error) {
    query := `SELECT ... WHERE user_id = $1`
    pkglog.L.Debugf("Executing query: %s with userID=%d", query, userID)
    
    rows, err := r.db.Query(query, userID)
    // ...
}
```

## Performance тестирование

### Benchmark Lives.Restore

```go
package valueobject

import (
	"testing"
	"time"
)

func BenchmarkLivesRestore(b *testing.B) {
	now := time.Now().UTC()
	lives := Lives{Count: 1, LastUpdateDate: now.Add(-100 * 24 * time.Hour)}

	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		_ = lives.Restore(now)
	}
}
```

Запуск:
```bash
go test -bench=. ./internal/domain/valueobject
```

## CI/CD интеграция

### GitHub Actions (.github/workflows/test.yml)

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: habits_bot_test
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-go@v2
        with:
          go-version: 1.23
      - run: go test -v ./...
      - run: go build -o habitbot .
```

## Типичные ошибки и решения

### Ошибка: "database connection refused"

**Решение:** Убедитесь, что PostgreSQL запущена:
```bash
# Linux
systemctl status postgresql

# macOS
brew services list | grep postgres

# Windows
sc query PostgreSQL
```

### Ошибка: "telegram bot token not valid"

**Решение:** Проверьте токен:
```bash
curl -X GET https://api.telegram.org/botYOUR_TOKEN/getMe
```

Должно вернуть JSON с информацией о боте.

### Ошибка: "pending checkin not found"

**Решение:** Это нормально если чек-ин уже был удалён после ответа пользователя. Проверьте логи для деталей.

