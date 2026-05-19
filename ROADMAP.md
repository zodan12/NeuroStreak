# 🚀 Дальнейшее развитие бота

## Возможные команды (готовые к реализации)

### 1. `/list` - Просмотр текущих привычек
```
Пользователь: /list

Бот отвечает:
📋 Ваши привычки:
1. 💪 Силовые тренировки (3 дня назад)
2. 👟 8–10 тыс. шагов (вчера)
3. 🚴 Зона 2 кардио (2 дня назад)

Всего: 3 привычки
```

**Реализация:**
```go
// internal/application/usecase/daily/list_habits.go
type ListHabitsUseCase struct {
    habitRepo repository.HabitRepository
}

func (uc *ListHabitsUseCase) Execute(userID int64) ([]HabitDTO, error) {
    // Получить привычки из БД
    // Отформатировать список
}
```

### 2. `/delete` - Удаление привычки
```
Пользователь: /delete

Бот отвечает:
Выберите привычку для удаления:
1️⃣ 💪 Силовые тренировки
2️⃣ 👟 8–10 тыс. шагов
...

Пользователь нажимает на кнопку
→ Привычка удаляется (архивируется)
```

**Реализация:**
```go
// internal/application/usecase/daily/delete_habit.go
type DeleteHabitUseCase struct {
    habitRepo repository.HabitRepository
}

func (uc *DeleteHabitUseCase) Execute(habitID HabitID) error {
    // Архивировать привычку (archived = true)
}
```

### 3. `/stats` - Статистика по привычкам
```
Пользователь: /stats

Бот отвечает:
📊 Статистика:
💪 Силовые тренировки: 12/15 (80%)
👟 Шаги: 25/30 (83%)
🚴 Кардио: 8/15 (53%)

Всего выполнено: 45/60 (75%)
```

**Реализация:**
```go
// internal/application/usecase/daily/get_stats.go
type GetStatsUseCase struct {
    habitRepo repository.HabitRepository
}

func (uc *GetStatsUseCase) Execute(userID int64) (StatsDTO, error) {
    // Подсчитать процент выполнения для каждой привычки
}
```

### 4. `/settings` - Настройки пользователя
```
Пользователь: /settings

Бот отвечает:
⚙️ Настройки:
🕐 Время утреннего уведомления: 8:00
🌙 Время вечернего уведомления: 20:00
🌍 Ваш timezone: Europe/Moscow

Выберите что изменить:
1️⃣ Время утреннего уведомления
2️⃣ Время вечернего уведомления
3️⃣ Timezone
```

**Реализация:**
```go
// Расширить таблицу users:
ALTER TABLE users ADD COLUMN morning_notification_time TIME;
ALTER TABLE users ADD COLUMN evening_notification_time TIME;

// internal/application/usecase/daily/update_settings.go
type UpdateSettingsUseCase struct {
    userRepo repository.UserRepository
}
```

### 5. Напоминания о невыполненных привычках
```
Система ежечасно проверяет:
- Есть ли привычки без отметки за сегодня?
- Если да → отправить напоминание

Пользователь видит:
⏰ Напоминание!
Не забудьте отметить:
- 💪 Силовые тренировки
- 👟 Шаги

[✅ Выполнил] [⏭️ Пропустить]
```

**Реализация:**
```go
// internal/application/usecase/daily/send_reminders.go
type SendRemindersUseCase struct {
    userRepo repository.UserRepository
    habitRepo repository.HabitRepository
    notifier port.Notifier
}

func (uc *SendRemindersUseCase) Execute() error {
    // Проверить для каждого пользователя
    // Отправить напоминания о невыполненных привычках
}
```

## Расширение БД

### Новые таблицы

```sql
-- Настройки пользователя
CREATE TABLE user_settings (
    user_id BIGINT PRIMARY KEY REFERENCES users(id),
    morning_notification_time TIME DEFAULT '08:00',
    evening_notification_time TIME DEFAULT '20:00',
    updated_at TIMESTAMP DEFAULT now()
);

-- Логирование взаимодействий
CREATE TABLE user_interactions (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    command VARCHAR(50) NOT NULL,
    interaction_type VARCHAR(20), -- 'command', 'button', 'message'
    data JSONB,
    created_at TIMESTAMP DEFAULT now()
);

-- История уведомлений
CREATE TABLE notification_history (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    habit_id UUID REFERENCES habits(id),
    notification_type VARCHAR(20), -- 'morning', 'evening', 'reminder'
    status VARCHAR(20), -- 'sent', 'failed', 'read'
    created_at TIMESTAMP DEFAULT now()
);
```

## Структура new Use Cases

```
internal/application/usecase/daily/
├── send_morning_stats.go           ✅ (существует)
├── send_evening_checkin.go         ✅ (существует)
├── process_pending.go              ✅ (существует)
├── show_habits.go                  ✅ (новое)
├── list_habits.go                  🔜 (todo)
├── delete_habit.go                 🔜 (todo)
├── get_stats.go                    🔜 (todo)
├── update_settings.go              🔜 (todo)
└── send_reminders.go               🔜 (todo)
```

## Обновление CallbackHandler

```go
// Добавить новые обработчики
func (h *CallbackHandler) HandleListCommand(userTelegramID int64) error
func (h *CallbackHandler) HandleDeleteCommand(userTelegramID int64) error
func (h *CallbackHandler) HandleStatsCommand(userTelegramID int64) error
func (h *CallbackHandler) HandleSettingsCommand(userTelegramID int64) error

// Обновить startTelegramListener
if command == "start" {
    handler.HandleStartCommand(...)
} else if command == "list" {
    handler.HandleListCommand(...)
} else if command == "delete" {
    handler.HandleDeleteCommand(...)
} else if command == "stats" {
    handler.HandleStatsCommand(...)
} else if command == "settings" {
    handler.HandleSettingsCommand(...)
}
```

## Календарь разработки

### Неделя 1
- [ ] Реализовать `/list` команду
- [ ] Реализовать `/delete` команду
- [ ] Добавить миграцию для таблицы `user_settings`

### Неделя 2
- [ ] Реализовать `/stats` команду
- [ ] Реализовать `/settings` команду
- [ ] Добавить обработку таймзон пользователя

### Неделя 3
- [ ] Реализовать систему напоминаний
- [ ] Добавить таблицу `notification_history`
- [ ] Настроить правильное время отправки уведомлений

### Неделя 4
- [ ] Добавить графики и визуализацию статистики
- [ ] Реализовать экспорт данных
- [ ] Написать unit-тесты

## Шаблон для новой команды

```go
package daily

import (
    "v2/internal/application/port"
    "v2/internal/domain/repository"
    pkglog "v2/internal/pkg/log"
)

type NewFeatureUseCase struct {
    userRepo  repository.UserRepository
    habitRepo repository.HabitRepository
    notifier  port.Notifier
}

func NewNewFeatureUseCase(
    userRepo repository.UserRepository,
    habitRepo repository.HabitRepository,
    notifier port.Notifier,
) *NewFeatureUseCase {
    return &NewFeatureUseCase{
        userRepo:  userRepo,
        habitRepo: habitRepo,
        notifier:  notifier,
    }
}

func (uc *NewFeatureUseCase) Execute(userID int64) error {
    // Реализовать логику
    return nil
}
```

## Тестирование новых фич

```bash
# Unit тесты
go test ./internal/application/usecase/daily/... -v

# Integration тесты
go test ./... -v -tags=integration

# BDD тесты (если будет)
go test ./... -v -tags=bdd
```

## Приоритеты

1. 🔴 **Критично**: `/list` - пользователь должен видеть свои привычки
2. 🟠 **Высокий**: `/delete` - пользователь должен удалять привычки
3. 🟡 **Средний**: `/stats` - пользователь должен видеть прогресс
4. 🟢 **Низкий**: `/settings` - опциональные настройки
5. 🔵 **Планирование**: напоминания и визуализация

## Обратная совместимость

Все новые фичи будут:
- ✅ Поддерживать существующие команды
- ✅ Не изменять структуру Entity
- ✅ Добавлять колонки в БД через миграции
- ✅ Логировать все операции
- ✅ Обрабатывать ошибки gracefully

