# 🔧 Отладка и Troubleshooting

## Частые проблемы и решения

### 1. "Conflict: terminated by other getUpdates request"

**Проблема:**
```
2026/05/19 11:21:39 Conflict: terminated by other getUpdates request; make sure that only one bot instance is running
```

**Причина:** Два экземпляра приложения слушают одного бота одновременно.

**Решение:**
```bash
# Найти все процессы Go
tasklist | findstr go.exe

# Убить все процессы
taskkill /F /IM go.exe

# Запустить заново
go run main.go
```

### 2. "database connection refused"

**Проблема:**
```
failed to connect to DB: dial tcp localhost:5434: connect: connection refused
```

**Причина:** PostgreSQL не запущена.

**Решение:**
```bash
# Поднять PostgreSQL через docker-compose
make start

# Или вручную
docker-compose up -d

# Проверить статус
docker ps | findstr postgres
```

### 3. "user not found"

**Проблема:**
```
time="..." level=error msg="failed to add habit: user not found"
```

**Причина:** Пользователь выбрал привычку без команды `/start`.

**Решение:**
Код уже обработан автоматически - пользователь будет создан при выборе привычки.

### 4. "Telegram bot token invalid"

**Проблема:**
```
failed to create telegram notifier: Unauthorized
```

**Причина:** Неверный токен в переменной окружения.

**Решение:**
```bash
# Проверить .env
cat .env | findstr TELEGRAM_BOT_TOKEN

# Обновить токен
# Скопировать новый от BotFather в Telegram

# Перезапустить приложение
go run main.go
```

### 5. "migrations failed"

**Проблема:**
```
ERROR: column "..." does not exist
```

**Причина:** Миграции не выполнились.

**Решение:**
```bash
# Откатить миграции
make db-down

# Очистить БД
docker-compose down -v

# Запустить заново
make start
```

## Логирование

### Уровни логирования

```go
pkglog.L.Debug("debug message")    // Подробная информация
pkglog.L.Info("info message")      // Важная информация
pkglog.L.Warn("warn message")      // Предупреждения
pkglog.L.Error("error message")    // Ошибки
```

### Где смотреть логи

**В консоли при запуске:**
```bash
go run main.go
```

**В Docker контейнере:**
```bash
docker logs habits_bot_db
```

**В БД (если реализовано):**
```sql
SELECT * FROM logs ORDER BY created_at DESC LIMIT 10;
```

## Отладка callback'ов

### Что видит бот

```go
// В callback_handler.go добавить debug логирование
pkglog.L.Debugf("Received callback: %v", query.Data)
pkglog.L.Debugf("From user: %d", query.From.ID)
pkglog.L.Debugf("Message ID: %d", query.Message.MessageID)
```

### Проверить формат callback

```bash
# Формат должен быть:
habit:resistance
habit:steps
habit:zone2cardio
habit:nosugar
habit:protein

# Не должно быть:
habit:Силовые_тренировки (кириллица)
habit:RESISTANCE (большие буквы)
```

## Отладка БД

### Проверить подключение

```bash
# Подключиться к БД
psql -h localhost -p 5434 -U postgres -d habits_bot

# Проверить таблицы
\dt

# Посмотреть структуру users
\d users

# Выполнить запрос
SELECT * FROM users LIMIT 5;

# Выход
\q
```

### Очистить данные тестирования

```sql
-- Посмотреть пользователей
SELECT * FROM users;

-- Удалить пользователя (с каскадом)
DELETE FROM users WHERE telegram_id = 5526891299;

-- Удалить все привычки пользователя
DELETE FROM habits WHERE user_id = 1;

-- Очистить всё
TRUNCATE TABLE habit_history CASCADE;
TRUNCATE TABLE habits CASCADE;
TRUNCATE TABLE pending_checkins CASCADE;
TRUNCATE TABLE users CASCADE;
```

## Отладка Telegram API

### Проверить авторизацию бота

```go
// В main.go после инициализации
if telegramBot != nil {
    pkglog.L.Infof("Bot username: %s", telegramBot.Self.UserName)
    pkglog.L.Infof("Bot ID: %d", telegramBot.Self.ID)
}
```

### Тестовое сообщение

```bash
# Отправить прямой запрос к API
curl -X POST https://api.telegram.org/bot$TOKEN/sendMessage \
  -d "chat_id=YOUR_ID&text=Test message"
```

## Performance

### Профилирование

```bash
# Собрать CPU profile
go run -cpuprofile=cpu.prof main.go

# Анализировать
go tool pprof cpu.prof

# Собрать memory profile
go run -memprofile=mem.prof main.go
go tool pprof mem.prof
```

### Оптимизация

- ✅ Кэширование списка привычек (DefaultHabits)
- ✅ Бэтч обновления в БД
- ✅ Индексы на часто запрашиваемые поля (telegram_id, user_id)
- ✅ Пулинг соединений БД

## Unit тестирование

### Пример теста

```go
package daily

import (
    "testing"
    "v2/internal/domain/entity"
    "v2/internal/repository/memory"
)

func TestAddUserHabit(t *testing.T) {
    userRepo := memory.NewInMemoryUserRepo()
    habitRepo := memory.NewInMemoryHabitRepo()
    
    notifier := &DummyNotifier{}
    
    usecase := NewShowHabitsUseCase(userRepo, habitRepo, notifier)
    
    err := usecase.AddUserHabit(12345, "resistance")
    if err != nil {
        t.Fatalf("expected no error, got %v", err)
    }
    
    // Проверить что привычка добавлена
    habits, _ := habitRepo.ListByUser(1, false)
    if len(habits) != 1 {
        t.Fatalf("expected 1 habit, got %d", len(habits))
    }
}
```

### Запуск тестов

```bash
# Все тесты
go test ./...

# С выводом
go test ./... -v

# Конкретный пакет
go test ./internal/application/usecase/daily -v

# С покрытием
go test ./... -cover

# HTML отчёт
go test ./... -coverprofile=coverage.out
go tool cover -html=coverage.out
```

## Monitoring

### Метрики для отслеживания

- 📊 Количество пользователей
- 📊 Количество привычек
- 📊 Процент выполнения
- 📊 Среднее время отклика API
- 📊 Ошибки

### Prometheus метрики

```go
// internal/infrastructure/metrics/prometheus.go
var (
    usersTotal = prometheus.NewCounterVec(...)
    habitsTotal = prometheus.NewCounterVec(...)
    commandDuration = prometheus.NewHistogramVec(...)
)

// Использование
commandDuration.WithLabelValues("start").Observe(duration)
```

## Backup & Recovery

### Backup БД

```bash
# Backup
docker exec habits_bot_db pg_dump -U postgres habits_bot > backup.sql

# Restore
docker exec -i habits_bot_db psql -U postgres habits_bot < backup.sql
```

### Миграции

```bash
# Текущая версия
make db-status

# Откатить на одну версию назад
make db-down

# Накатить все миграции
make db-migrate
```

## Документация кода

### Комментарии

```go
// Export-уровневые функции должны иметь комментарии
// NewShowHabitsUseCase создаёт новый use case для отправки привычек
func NewShowHabitsUseCase(...) *ShowHabitsUseCase {

// Package-level комментарий
// Package daily содержит use cases для ежедневных операций
package daily
```

### Примеры использования

```go
// Пример: как использовать ShowHabitsUseCase
//
// uc := NewShowHabitsUseCase(userRepo, habitRepo, notifier)
// err := uc.Execute(userID)
// if err != nil {
//     log.Fatal(err)
// }
func (uc *ShowHabitsUseCase) Execute(telegramID int64) error {
```

## Шаг за шагом отладка

### Если что-то не работает:

1. **Проверить логи**
   ```bash
   go run main.go 2>&1 | grep -i error
   ```

2. **Убедиться что процессы запущены**
   ```bash
   docker ps
   tasklist | findstr go.exe
   ```

3. **Проверить БД**
   ```bash
   psql -h localhost -p 5434 -U postgres -d habits_bot -c "SELECT 1"
   ```

4. **Перезагрузить приложение**
   ```bash
   taskkill /F /IM go.exe
   make start
   go run main.go
   ```

5. **Очистить логи и кэши**
   ```bash
   make db-down
   docker-compose down -v
   make start
   ```

6. **Проверить обновления кода**
   ```bash
   go mod tidy
   go build -v
   ```

## Горячие клавиши VSCode

- `Ctrl+Shift+D` - Debug
- `Ctrl+B` - Build
- `Ctrl+Shift+`` - Terminal
- `Ctrl+K Ctrl+C` - Comment
- `Ctrl+K Ctrl+U` - Uncomment

## Полезные команды

```bash
# Скопировать в буфер обмена
cat CHECKLIST.md | clip

# Просмотреть логи в реальном времени
Get-Content main.log -Tail 10 -Wait

# Проверить портконнект
Test-NetConnection localhost -Port 5434

# Убить процесс по имени
Stop-Process -Name go -Force
```

