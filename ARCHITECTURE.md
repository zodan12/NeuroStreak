# Architecture Documentation - Habit Bot Backend

## Overview

Проект реализован на основе **Clean Architecture (Hexagonal Architecture)** для обеспечения:
- ✅ Независимости от фреймворков и библиотек
- ✅ Тестируемости бизнес-логики
- ✅ Гибкости при смене реализации (БД, мессенджер, scheduler)
- ✅ Разделения ответственности между слоями

## Слои архитектуры

### 1. Domain Layer (Бизнес-логика) 📦

**Расположение:** `internal/domain/`

Содержит **только бизнес-логику** без зависимостей от фреймворков.

#### Entity: User
```go
type User struct {
    ID         int64     // Primary key in DB
    TelegramID int64     // Идентификатор в Telegram
    Timezone   string    // IANA timezone (e.g. "Europe/Moscow")
    CreatedAt  time.Time
}
```
**Ответственность:** Хранение данных пользователя.

#### Entity: Habit
```go
type Habit struct {
    ID                 valueobject.HabitID
    UserID             int64
    Title              string
    CreatedAt          time.Time
    Archived           bool
    Lives              valueobject.Lives      // 0-2 жизни
    LastCompletionDate *time.Time             // Последняя отметка
    History            []time.Time            // Все отметки (аудит)
}
```

**Методы:**
- `NewHabit()` - создание новой привычки с 2 жизнями
- `MarkCompleted()` - отметить как выполненную
- `BurnLife()` - сжечь 1 жизнь
- `RestoreLives()` - восстановить жизни (если прошло 7+ дней)
- `DaysPassed()` - вернуть дни (0 если жизни = 0)

**Ответственность:**
- Бизнес-логика расчёта дней и жизней
- Валидация состояния привычки
- Аудит выполнения (History)

#### Value Object: Lives
```go
type Lives struct {
    Count          int       // 0-2
    LastUpdateDate time.Time // Дата последнего изменения
}
```

**Логика восстановления:**
- Каждые 7 дней автоматически восстанавливается 1 жизнь
- Максимум 2 жизни
- `CanRestore(now)` считает: (дни с LastUpdateDate) / 7
- `Restore(now)` применяет и сдвигает LastUpdateDate

**Почему Value Object?**
- Инкапсулирует логику жизней отдельно
- Многоразово используется
- Имеет свои правила валидации

#### Value Object: Progress
```go
type Progress struct {
    DaysPassed int // 0-66
    TotalDays  int // Фиксированно 66
}
```

**Методы:**
- `Percent()` - процент выполнения (0-100%)

#### Value Object: HabitID
```go
type HabitID string // UUID
```

**Зачем отдельный тип?**
- Type-safety: не перепутаешь habitID с обычной строкой
- Упрощает рефакторинг (если поменяется формат ID)

#### Interfaces: Repository

**Зачем интерфейсы в domain layer?**
Это паттерн **Dependency Inversion**: domain зависит от абстракции, а не от конкретной реализации БД.

```go
type UserRepository interface {
    GetByTelegramID(telegramID int64) (*User, error)
    Save(user *User) error
    ListAll() ([]*User, error)
}

type HabitRepository interface {
    Create(h *Habit) error
    GetByID(id HabitID) (*Habit, error)
    ListByUser(userID int64, includeArchived bool) ([]*Habit, error)
    Update(h *Habit) error
    Archive(id HabitID) error
    AppendHistory(id HabitID, t time.Time) error
    CreatePendingCheckin(habitID HabitID, userID int64, dueAt time.Time) error
    ListPendingCheckinsDue(before time.Time) ([]PendingCheckin, error)
    DeletePendingCheckin(habitID HabitID) error
}
```

### 2. Application Layer (Use Cases) 🎯

**Расположение:** `internal/application/`

Содержит **orchestration логику** для объединения domain entities и external services.

#### Port: Notifier (интерфейс)
```go
type Notifier interface {
    SendMorning(userTelegramID int64, message string) error
    SendEveningCheckIn(userTelegramID int64, message string, callbackData string) error
}
```

**Зачем порт?**
Application layer не должна зависеть от конкретного мессенджера (Telegram, Slack, SMS).

#### Port: TimeProvider (интерфейс)
```go
type TimeProvider interface {
    NowUTC() time.Time
}
```

**Зачем порт?**
Упрощает тестирование: можно замокать время вместо `time.Now()`.

#### Use Case: SendMorningStatsUseCase

**Когда запускается:** Каждый день в 9:00 (локальное время пользователя)

**Что делает:**
1. Получает всех пользователей из UserRepository
2. Для каждого пользователя:
   - Конвертирует текущее UTC время в его Timezone
   - Проверяет, сейчас ли 9:00 в его времени
   - Получает его привычки
   - Для каждой привычки:
     - Восстанавливает жизни (если прошло 7+ дней)
     - Вычисляет дни и прогресс
     - Формирует сообщение: название, дни/66, %, жизни, мотивация
     - Отправляет через Notifier

**Псевдокод:**
```
for user in userRepo.ListAll():
    userLocalTime = now.In(user.Timezone)
    if userLocalTime.Hour() != 9:
        continue
    
    for habit in habitRepo.ListByUser(user.ID):
        habit.RestoreLives(now)
        days = habit.DaysPassed(now)
        percent = days / 66 * 100
        message = format(habit.Title, days, percent, hearts, motivation)
        notifier.SendMorning(user.TelegramID, message)
```

#### Use Case: SendEveningCheckInUseCase

**Когда запускается:** Каждый день в 20:00 (локальное время пользователя)

**Что делает:**
1. Получает всех пользователей и их привычки (аналогично morning)
2. Отправляет inline-опрос с кнопками ✅ / ❌
3. Создаёт запись PendingCheckin(dueAt = now + 12h)
4. При нажатии кнопки пользователем: вызывает `HandleCheckInResponse`

**Обработка ответа:**
- Удаляет PendingCheckin из БД (пользователь ответил)
- Если "Да" → отмечает как выполненную, добавляет в History
- Если "Нет" → сжигает 1 жизнь, отправляет уведомление

**Мотивация PendingCheckin:**
- Если пользователь не ответил в течение 12 часов → сгорает жизнь
- Это обрабатывает отдельный use case: ProcessPendingCheckinsUseCase

#### Use Case: ProcessPendingCheckinsUseCase

**Когда запускается:** Каждую минуту (scheduler)

**Что делает:**
1. Получает все PendingCheckin с `dueAt <= now`
2. Для каждого:
   - Получает привычку
   - Сжигает 1 жизнь (считает как "нет ответа")
   - Отправляет уведомление пользователю
   - Удаляет из PendingCheckins

**Зачем нужна эта логика?**
Если пользователь просто забыл ответить на чек-ин, через 12 часов потеряет жизнь (как наказание за неответ).

### 3. Infrastructure Layer (Детали реализации) 🔧

**Расположение:** `internal/infrastructure/`

Содержит конкретные реализации портов и работу с внешними сервисами.

#### Database: PostgreSQL

**Файлы:**
- `database/postgres.go` - инициализация подключения
- `database/user_repository.go` - реализация UserRepository для PostgreSQL
- `database/habit_repository.go` - реализация HabitRepository для PostgreSQL

**Особенности:**
- Использует `database/sql` (стандартная библиотека)
- Все ошибки оборачиваются в кастомные типы (`NotFoundError`, `RepositoryError`)
- SQL queries параметризованы для защиты от SQL-injection
- Загрузка истории привычек оптимизирована в отдельный метод

**Миграции (Goose):**
```sql
-- 00001: Users
-- 00002: Habits (с полями для жизней и дат)
-- 00003: Habit History (аудит выполнений)
-- 00004: Pending Checkins (ожидающие ответы)
```

#### Telegram: Real Notifier

**Файл:** `telegram/telegram_notifier.go`

**Реализует:** `port.Notifier` интерфейс

**Методы:**
- `SendMorning()` - просто текст
- `SendEveningCheckIn()` - текст + inline-кнопки ✅ Да / ❌ Нет

**Format callback данных:**
```
"checkin:{habitID}:yes"  // Пользователь ответил Да
"checkin:{habitID}:no"   // Пользователь ответил Нет
```

#### Telegram: Dummy Notifier

**Файл:** `telegram/dummy_notifier.go`

**Используется для:** Локального тестирования без Telegram API

**Что делает:** Логирует сообщения вместо отправки

#### Config

**Файл:** `config/config.go`

**Загружает из переменных окружения:**
```
TELEGRAM_BOT_TOKEN
DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME
```

**Fallback значения:** localhost, 5432, postgres, etc.

#### Time Provider

**Файл:** `time/time_provider.go`

**Реализует:** `port.TimeProvider` интерфейс

**Зачем отдельный provider?**
- Упрощает unit-тестирование (можно замокать время)
- Централизует источник времени

### 4. Delivery Layer (API Handler) 📡

**Расположение:** `internal/delivery/`

Содержит handler'ы для внешних событий (callback'и от Telegram).

#### Telegram: CallbackHandler

**Файл:** `telegram/callback_handler.go`

**Что делает:**
1. Получает `CallbackQuery` от Telegram
2. Парсит `callback_data`: `"checkin:HABIT_ID:yes"`
3. Вызывает `SendEveningCheckInUseCase.HandleCheckInResponse()`
4. Отправляет confirm через Telegram

**Обработка ошибок:**
- Логирует ошибку
- Отправляет пользователю сообщение об ошибке
- Подтверждает callback (чтобы Telegram не показал ошибку)

### 5. Repository Layer (In-Memory для тестов) 🧪

**Расположение:** `internal/repository/memory/`

**Используется для:**
- Unit-тестирования
- Локальной разработки без БД
- Demo-примеров

**Реализует те же интерфейсы что и PostgreSQL.**

### 6. Utilities 🔨

#### Logging Package

**Файл:** `pkg/log/logger.go`

**Используется:** `logrus` для структурированного логирования

```go
pkglog.L.Infof("User %d created", userID)
pkglog.L.Errorf("Failed to save: %v", err)
pkglog.L.Warnf("Pending checkin delayed")
```

#### Error Handling Package

**Файл:** `pkg/errors/errors.go`

**Типы ошибок:**
```go
type NotFoundError struct
type ValidationError struct
type RepositoryError struct
```

**Преимущества:**
- Type assertion в handlers: `if err.(NotFoundError) { ... }`
- Правильные HTTP status codes: 404, 400, 500
- Структурированная обработка

## Data Flow

### Morning Notification Flow

```
Scheduler (every 1min)
  ↓
SendMorningStatsUseCase.Execute()
  ↓
userRepo.ListAll() → получить всех пользователей
  ↓
for each user:
  habitRepo.ListByUser(userID) → привычки пользователя
  ↓
  for each habit:
    habit.RestoreLives(now) → восстановить жизни (логика в domain)
    days = habit.DaysPassed(now) → вычислить дни
    notifier.SendMorning() → отправить telegram/log
```

### Evening CheckIn Flow

```
Scheduler (every 1min)
  ↓
SendEveningCheckInUseCase.Execute()
  ↓
notifier.SendEveningCheckIn() → отправить опрос с кнопками
  ↓
habitRepo.CreatePendingCheckin() → создать запись (dueAt = now+12h)
  ↓
USER CLICKS BUTTON (через 10 секунд или через день...)
  ↓
Telegram CallbackQuery
  ↓
CallbackHandler.HandleCallback()
  ↓
SendEveningCheckInUseCase.HandleCheckInResponse()
  ↓
if answer == "yes":
  habit.MarkCompleted()
  habitRepo.AppendHistory()
  habitRepo.Update()
else:
  habit.BurnLife()
  habitRepo.Update()
  notifier.SendMorning() → "у вас сгорела жизнь"
  ↓
habitRepo.DeletePendingCheckin() → очистить
```

### Pending CheckIn Processing Flow

```
Scheduler (every 1min)
  ↓
ProcessPendingCheckinsUseCase.Execute()
  ↓
habitRepo.ListPendingCheckinsDue(now) → получить просроченные
  ↓
for each pending:
  habit.BurnLife() → сжечь 1 жизнь
  habitRepo.Update()
  notifier.SendMorning() → "вы не ответили, жизнь сгорела"
```

## Key Design Decisions

### 1. Почему Lives как Value Object?

```go
// ❌ Плохо: разбросанная логика
habit.Lives = habit.Lives - 1
if habit.Lives < 0 { habit.Lives = 0 }

// ✅ Хорошо: инкапсуляция в value object
habit.BurnLife(now)  // Lives сам собой знает правила
```

### 2. Почему отдельные Use Cases?

```go
// ❌ Плохо: один большой usecase
func (u *SendNotificationsUseCase) Execute() { ... }

// ✅ Хорошо: разделённая ответственность
SendMorningStatsUseCase.Execute()      // 9:00
SendEveningCheckInUseCase.Execute()    // 20:00
ProcessPendingCheckinsUseCase.Execute() // every min
```

### 3. Почему TimeProvider интерфейс?

```go
// ❌ Плохо: hard-coded time
now := time.Now()

// ✅ Хорошо: инъекция зависимости
now := uc.timeProvider.NowUTC()  // можно замокать в тестах
```

### 4. Почему PendingCheckin в отдельной таблице?

```
Вариант 1: Ждём 12 часов, потом обновляем Habit.lives
Вариант 2: Храним PendingCheckin, обрабатываем через scheduler ✅

Преимущество Варианта 2:
- Можно отследить, когда был отправлен чек-ин
- Можно переотправить если ошибка
- Аудит: когда был создан/удалён pending
- Не блокируем обновление Habit записей
```

## Coupling & Cohesion

### Low Coupling ✅
- Domain не зависит от Infrastructure
- Application не зависит от конкретной БД/мессенджера
- Любой компонент может быть заменён

### High Cohesion ✅
- Каждый use case имеет одну ответственность
- Каждый слой имеет чётко определённую роль
- Related domain logic собрана в одного Entity/ValueObject

## Testing Strategy

### Unit Tests (Domain)
```go
TestHabitBurnLife() // Lives сжигаются правильно?
TestLivesRestore()  // Жизни восстанавливаются каждые 7 дней?
TestDaysPassed()    // Дни считаются правильно?
```

### Integration Tests (Application + In-Memory)
```go
TestSendMorningStatsUseCase()      // Правильное сообщение?
TestSendEveningCheckInUseCase()    // Callback обрабатывается?
TestProcessPendingCheckinsUseCase() // Неответы обрабатываются?
```

### End-to-End Tests (with Real DB)
```bash
go test -tags=integration ./...
```

## Future Extensions

### Adding new features

1. **Напоминания по SMS:**
   - Создать `SmsNotifier` реализующий `port.Notifier`
   - Injectionить в use cases
   - Готово!

2. **Поддержка других мессенджеров (Slack, Discord):**
   - Той же логики следуя port интерфейс
   - Новый `delivery/slack/` или `delivery/discord/`

3. **Экспорт статистики (CSV, PDF):**
   - Новый use case: `ExportHabitStatsUseCase`
   - Новый delivery handler

4. **Ограничения и квоты:**
   - Добавить `LimiterService` в infrastructure
   - Использовать в application layer

## Deployment

### Docker

```dockerfile
FROM golang:1.23 AS builder
WORKDIR /app
COPY . .
RUN go build -o habitbot main.go

FROM scratch
COPY --from=builder /app/habitbot /habitbot
COPY migrations /migrations
EXPOSE 8080
ENV PORT=8080
CMD ["/habitbot"]
```

### Environment-based Configuration

- Development: In-Memory DB, Dummy Notifier
- Staging: PostgreSQL, Real Telegram (test bot)
- Production: PostgreSQL, Real Telegram (prod bot)

Всё управляется переменными окружения — no code changes needed!

## Metrics & Monitoring

### Потенциальные метрики

```go
// Добавить в use cases
metrics.HabitCreatedCounter.Inc()
metrics.LivesBurnedHistogram.Observe(float64(burned))
metrics.NotificationErrorsCounter.Inc()
metrics.PendingCheckinsProcessedGauge.Set(float64(processed))
```

Интеграция с Prometheus для production системы.

