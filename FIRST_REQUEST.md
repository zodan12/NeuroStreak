# Запуск бота и отправка первого запроса

## Требования
- PostgreSQL запущен на порту 5434
- Все миграции выполнены
- Переменные окружения установлены в `.env`

## Быстрый старт

### 1. Поднять БД и выполнить миграции
```bash
make start
```

### 2. Запустить приложение
```bash
go run main.go
```

Вы должны увидеть логи:
```
time="..." level=info msg="Habit bot backend - starting"
time="..." level=info msg="Successfully connected to PostgreSQL"
time="..." level=info msg="Authorized on account twoversion_bot"
time="..." level=info msg="Cron scheduler started"
time="..." level=info msg="Telegram listener started"
```

## Отправка первого запроса в Telegram

### Шаг 1: Отправить команду `/start`
Откройте чат с ботом `@twoversion_bot` в Telegram и отправьте команду:
```
/start
```

Бот ответит со списком доступных привычек:
```
👋 Добро пожаловать! Выбери привычку для добавления:

• 💪 Силовые тренировки / Resistance training (3–5 раз в неделю)
• 👟 8–10 тыс. шагов в день + прогулки после еды
• 🚴 Зона 2 кардио (спокойный бег/велосипед)
• 🍎 Отказ от сахара / ультра-обработанных продуктов
• 🥚 Высокобелковое питание (protein optimization)
```

### Шаг 2: Выбрать привычку
Нажмите на любую кнопку с названием привычки.

Бот ответит:
```
✅ Привычка успешно добавлена!
```

## Архитектура

### Компоненты

**ShowHabitsUseCase** (`internal/application/usecase/daily/show_habits.go`)
- Обрабатывает команду `/start`
- Отправляет список доступных привычек
- Добавляет выбранную привычку в БД

**CallbackHandler** (`internal/delivery/telegram/callback_handler.go`)
- Обрабатывает callback'и от inline-кнопок
- Поддерживает:
  - `habit:HABIT_ID` - выбор привычки
  - `checkin:HABIT_ID:yes/no` - ответ на вечерний чек-ин

**Notifier** (`internal/application/port/notification.go`)
- Интерфейс для отправки сообщений
- TelegramNotifier - отправляет через Telegram Bot API
- DummyNotifier - логирует вместо отправки

## Список доступных привычек

| ID | Название |
|---|---|
| `resistance` | 💪 Силовые тренировки / Resistance training (3–5 раз в неделю) |
| `steps` | 👟 8–10 тыс. шагов в день + прогулки после еды |
| `zone2cardio` | 🚴 Зона 2 кардио (спокойный бег/велосипед) |
| `nosugar` | 🍎 Отказ от сахара / ультра-обработанных продуктов |
| `protein` | 🥚 Высокобелковое питание (protein optimization) |

## Поток данных

```
/start команда
    ↓
CallbackHandler.HandleStartCommand()
    ↓
ShowHabitsUseCase.Execute()
    ↓
Проверка/создание пользователя в БД
    ↓
Отправка списка привычек с inline-кнопками
    
Нажатие на кнопку с привычкой
    ↓
CallbackHandler.HandleCallback()
    ↓
CallbackHandler.handleHabitSelection()
    ↓
ShowHabitsUseCase.AddUserHabit()
    ↓
Проверка/создание пользователя в БД
    ↓
Создание записи привычки в таблице `habits`
    ↓
Отправка сообщения об успехе
```

## Структура БД

### Таблица `users`
```sql
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    telegram_id BIGINT UNIQUE NOT NULL,
    timezone VARCHAR(50) NOT NULL DEFAULT 'Europe/Moscow',
    created_at TIMESTAMP NOT NULL DEFAULT now()
);
```

### Таблица `habits`
```sql
CREATE TABLE habits (
    id UUID PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    title VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    last_completion_date TIMESTAMP
);
```

## Принципы

✅ **SOLID**
- Каждый компонент отвечает за одно
- Dependency Injection для всех зависимостей
- Интерфейсы вместо конкретных реализаций

✅ **Чистая архитектура**
- Разделение на слои: Domain, Application, Infrastructure, Delivery
- Независимость от фреймворков (интерфейсы в port)
- Инкапсуляция в Entity (приватные поля + геттеры)

✅ **Инкапсуляция**
- Все поля в Entity приватные
- Публичные геттеры для чтения
- Сеттеры только где необходимо (для загрузки из БД)

