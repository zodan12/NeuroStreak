# Habit Bot Backend - Go

Backend для Telegram-бота формирования полезных привычек с использованием **Clean Architecture (Hexagonal Architecture)**.

## Основные возможности

- ✅ Управление привычками (создание, просмотр, архивирование)
- ✅ Фиксированная цель: **66 дней** для формирования привычки
- ✅ **Игровая механика "Жизни"**:
  - Каждая привычка имеет **2 жизни максимум**
  - Если пользователь не ответил на вечерний чек-ин → сгорает 1 жизнь
  - 1 жизнь восстанавливается **каждые 7 дней** автоматически
  - При 0 жизней прогресс обнуляется

- ✅ **Утреннее сообщение (9:00 по местному времени)**:
  - Название привычки
  - Прогресс: дни прошло / 66
  - Процент выполнения
  - Статус жизней (❤️ 2/2, ❤️ 1/2 или 💀 0/2)
  - Мотивационное сообщение

- ✅ **Вечерний чек-ин (20:00 по местному времени)**:
  - Опрос: "Выполнил ли ты сегодня привычку?"
  - Inline-кнопки: ✅ Да / ❌ Нет
  - Автоматическая обработка неответов (через 12 часов → потеря жизни)

- ✅ **Поддержка часовых поясов** (IANA timezone)
- ✅ **PostgreSQL** для хранения данных
- ✅ **Логирование** на logrus
- ✅ **Кастомные ошибки** для лучшей обработки
- ✅ **Scheduler** на robfig/cron для планирования задач

## Архитектура

### Clean Architecture (Hexagonal Architecture)

```
internal/
├── domain/                 # Бизнес-логика (entities, value objects, interfaces)
│   ├── entity/            # User, Habit
│   ├── valueobject/       # HabitID, Lives, Progress
│   └── repository/        # Интерфейсы репозиториев
│
├── application/           # Use Cases и DTOs
│   ├── dto/              # Данные для передачи
│   ├── port/             # Интерфейсы для внешних сервисов
│   └── usecase/daily/    # SendMorningStatsUseCase, SendEveningCheckInUseCase, ProcessPendingCheckinsUseCase
│
├── infrastructure/        # Реализация деталей (DB, Telegram, Config)
│   ├── database/         # PostgreSQL репозитории, миграции
│   ├── telegram/         # Telegram Bot API notifier
│   ├── config/           # Загрузка конфигурации из env
│   └── time/             # TimeProvider
│
├── delivery/             # HTTP/Telegram handlers
│   └── telegram/         # Callback handler для обработки inline-кнопок
│
├── repository/memory/    # In-memory репозитории для тестирования
└── pkg/                  # Utility пакеты
    ├── log/             # Логирование (logrus)
    └── errors/          # Кастомные ошибки
```

## Технический стек

- **Go** 1.23+
- **PostgreSQL** 12+
- **goose** (v3) - миграции БД
- **telegram-bot-api** (v5) - Telegram Bot API
- **robfig/cron** (v3) - планирование задач
- **logrus** - логирование
- **google/uuid** - генерация UUID

## Установка и запуск

### Требования

- Go 1.23+
- PostgreSQL 12+
- Telegram Bot Token (получить можно у @BotFather)

### Шаг 1: Клонирование и установка зависимостей

```bash
cd C:\Users\goldo\GolandProjects\v2
go mod download
go mod tidy
```

### Шаг 2: Создание БД PostgreSQL

```bash
createdb habits_bot
```

### Шаг 3: Запуск миграций Goose

```bash
go run github.com/pressly/goose/v3/cmd/goose@latest -dir migrations postgres "host=localhost port=5432 user=postgres password=postgres dbname=habits_bot sslmode=disable" up
```

### Шаг 4: Установка переменных окружения

```bash
# .env или переменные окружения системы
set TELEGRAM_BOT_TOKEN=<your-telegram-token>
set DB_HOST=localhost
set DB_PORT=5432
set DB_USER=postgres
set DB_PASSWORD=postgres
set DB_NAME=habits_bot
```

### Шаг 5: Запуск приложения

```bash
go run main.go
```

## Использование только In-Memory (без БД)

Если вы не хотите использовать PostgreSQL, приложение автоматически переключится на in-memory репозитории:

```bash
go run main.go
```

При этом используется `DummyNotifier` вместо Telegram API.

## Ключевые компоненты

### Domain Layer (Бизнес-логика)

#### `entity/Habit`
- **ID**: UUID привычки
- **UserID**: ID пользователя Telegram
- **Title**: Название привычки
- **Lives**: Текущее количество жизней (0-2)
- **LastUpdateDate**: Дата последнего восстановления жизни
- **LastCompletionDate**: Дата последней отметки выполнения
- **History**: Массив дат выполнений
- **DaysPassed(now)**: Вычисляет пройденные дни (0 если жизни = 0)

#### `valueobject/Lives`
- **Count**: Текущие жизни (0-2)
- **LastUpdateDate**: UTC дата последнего обновления
- **CanRestore(now)**: Сколько жизней можно восстановить (1 жизнь / 7 дней)
- **Restore(now)**: Применяет восстановление и обновляет дату

#### `valueobject/Progress`
- **DaysPassed**: Дни выполнения
- **TotalDays**: Всего дней (66)
- **Percent()**: Процент выполнения (0-100)

### Application Layer (Use Cases)

#### `SendMorningStatsUseCase`
Запускается в 9:00 локального времени каждого пользователя:
1. Берёт все привычки пользователя
2. Восстанавливает жизни при необходимости
3. Формирует и отправляет утреннее сообщение со статистикой

#### `SendEveningCheckInUseCase`
Запускается в 20:00 локального времени:
1. Берёт все привычки пользователя
2. Отправляет inline-опрос: "Выполнил ли ты сегодня привычку?"
3. Создаёт `PendingCheckin` запись (dueAt = now + 12 часов)
4. Обрабатывает callback'и нажатия кнопок (Да/Нет) через `HandleCheckInResponse`
   - "Да" → отмечает как выполненную, добавляет в историю
   - "Нет" → сжигает 1 жизнь

#### `ProcessPendingCheckinsUseCase`
Запускается каждую минуту:
1. Берёт все `PendingCheckin` записи с `dueAt <= now`
2. Для каждой: сжигает 1 жизнь (считает как "нет ответа")
3. Уведомляет пользователя об утрате жизни

### Infrastructure Layer

#### `database/PostgresUserRepository` и `database/PostgresHabitRepository`
Реализация репозиториев для PostgreSQL с полной поддержкой CRUD операций.

#### `database/postgres.go`
Инициализирует подключение к PostgreSQL.

#### `telegram/TelegramNotifier`
Реализует `port.Notifier` интерфейс:
- **SendMorning()**: Отправляет утреннее сообщение со статистикой
- **SendEveningCheckIn()**: Отправляет опрос с inline-кнопками

#### `telegram/DummyNotifier`
Тестовая реализация для локальной разработки (логирует вместо отправки).

### Delivery Layer

#### `delivery/telegram/CallbackHandler`
Обрабатывает callback'и от inline-кнопок Telegram:
- Парсит формат: `"checkin:HABIT_ID:yes"` или `"checkin:HABIT_ID:no"`
- Вызывает `SendEveningCheckInUseCase.HandleCheckInResponse()`
- Отправляет уведомление об обработке

## Логирование

Используется **logrus**. Все ошибки и важные события логируются:

```go
pkglog.L.Infof("User %d created habit %s", userID, title)
pkglog.L.Errorf("failed to get habit: %v", err)
pkglog.L.Warnf("pending checkin processing delayed")
```

## Кастомные ошибки

Все ошибки обёрнуты в кастомные типы:

```go
type NotFoundError struct{ Msg string }
type ValidationError struct{ Msg string }
type RepositoryError struct{ Msg string }
```

Позволяет правильно обрабатывать разные типы ошибок в delivery слое.

## Миграции БД

### 00001_create_users_table.sql
Таблица пользователей с Telegram ID и timezone.

### 00002_create_habits_table.sql
Таблица привычек с полями для жизней и дат обновления.

### 00003_create_habit_history_table.sql
Таблица истории выполнений (аудит и расчёты).

### 00004_create_pending_checkins_table.sql
Таблица ожидающих чек-инов для обработки неответов.

## Планирование (Scheduler)

Используется **robfig/cron v3** с расписанием:

```go
// Запуск каждую минуту — usecases сами проверяют локальное время пользователя
c.AddFunc("@every 1m", func() { morning.Execute() })
c.AddFunc("@every 1m", func() { evening.Execute() })
c.AddFunc("@every 1m", func() { pendingProcessor.Execute() })
```

Это позволяет:
1. Использовать один scheduler для всех пользователей
2. Каждый usecase проверяет локальное время пользователя перед отправкой
3. Гибко менять расписание без пересборки

## Примеры использования

### Создание пользователя и привычки (programmatically)

```go
user := entity.NewUser(123456789, "Europe/Moscow")
err := userRepo.Save(user)

habit, err := entity.NewHabit(user.ID, "30 отжиманий", time.Now())
err = habitRepo.Create(habit)
```

### Обработка callback от Telegram

```go
// Когда пользователь нажимает кнопку "Да" или "Нет"
err := evening.HandleCheckInResponse(habitID, userTelegramID, "yes")
// or
err := evening.HandleCheckInResponse(habitID, userTelegramID, "no")
```

### Проверка статуса жизней

```go
habit, _ := habitRepo.GetByID(habitID)
days := habit.DaysPassed(time.Now())
percent := int(float64(days) / 66.0 * 100)

fmt.Printf("День %d/66 (%d%%) | Жизни: %d/2\n", days, percent, habit.Lives.Count)
// Output: День 10/66 (15%) | Жизни: 2/2
```

## Тестирование

Проект включает in-memory репозитории для юнит-тестирования без БД:

```bash
go test ./internal/...
```

## Расширение функционала

### Добавление новых Use Cases

1. Создайте файл в `internal/application/usecase/`
2. Имплементируйте нужные интерфейсы репозиториев и портов
3. Зарегистрируйте в `main.go` и планировщике при необходимости

### Изменение расписания

Отредактируйте в `main.go`:

```go
// Утро в 8:00 вместо 9:00
// Но это требует изменения логики в SendMorningStatsUseCase

// Или используйте cron expression напрямую:
c.AddFunc("0 9 * * *", func() { morning.Execute() }) // UTC
```

### Поддержка других мессенджеров

Создайте новую реализацию `port.Notifier`:

```go
type SlackNotifier struct {
    client *slack.Client
}

func (s *SlackNotifier) SendMorning(userID int64, message string) error {
    // реализация
}
```

## Структура данных в БД

### Users
```sql
id BIGSERIAL
telegram_id BIGINT UNIQUE
timezone VARCHAR(64)
created_at TIMESTAMP
```

### Habits
```sql
id UUID PRIMARY KEY
user_id BIGINT FOREIGN KEY
title VARCHAR(255)
created_at TIMESTAMP
archived BOOLEAN
lives INT (0-2)
last_update_date TIMESTAMP (дата последнего восстановления жизни)
last_completion_date TIMESTAMP (дата последней отметки)
```

### Habit History
```sql
id BIGSERIAL
habit_id UUID FOREIGN KEY
completed_at TIMESTAMP (когда была отмечена привычка)
```

### Pending Checkins
```sql
id BIGSERIAL
habit_id UUID FOREIGN KEY
user_id BIGINT FOREIGN KEY
sent_at TIMESTAMP (когда отправлен чек-ин)
due_at TIMESTAMP (deadline для ответа, default +12h)
```

## Лицензия

MIT

## Контакты

Для вопросов по архитектуре и расширению функционала смотрите комментарии в коде.

