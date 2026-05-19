# ✅ Реализация обработки /start и выбора привычек

## Что было сделано

### 1. Создан новый Use Case - ShowHabitsUseCase
**Файл:** `internal/application/usecase/daily/show_habits.go`

Реализует две основные функции:
- **Execute(telegramID)** - обрабатывает команду `/start`, создаёт пользователя (если не существует), отправляет список привычек
- **AddUserHabit(telegramID, habitID)** - добавляет выбранную привычку в БД

Список доступных привычек:
1. 💪 Силовые тренировки (resistance)
2. 👟 8–10 тыс. шагов в день (steps)
3. 🚴 Зона 2 кардио (zone2cardio)
4. 🍎 Отказ от сахара (nosugar)
5. 🥚 Высокобелковое питание (protein)

### 2. Расширен интерфейс Notifier
**Файл:** `internal/application/port/notification.go`

Добавлен:
- **Button** - структура для представления inline-кнопки Telegram
- **NotifyWithButtons()** - метод для отправки сообщений с кнопками

### 3. Реализована поддержка новых методов уведомлений
**Файлы:**
- `internal/infrastructure/telegram/telegram_notifier.go` - реальная реализация для Telegram
- `internal/infrastructure/telegram/dummy_notifier.go` - mock для тестирования

### 4. Обновлен CallbackHandler
**Файл:** `internal/delivery/telegram/callback_handler.go`

Добавлены:
- **HandleStartCommand()** - обрабатывает команду `/start`
- **handleHabitSelection()** - обрабатывает выбор привычки из меню
- **handleCheckInResponse()** - обрабатывает существующие чек-ины (рефакторинг)

Поддерживаемые callback'ы:
- `habit:HABIT_ID` - выбор привычки
- `checkin:HABIT_ID:yes/no` - ответ на вечерний чек-ин

### 5. Обновлен main.go
**Файл:** `main.go`

Изменения:
- Инициализирована ShowHabitsUseCase
- Добавлена обработка текстовых сообщений (команд) в startTelegramListener
- Передача ShowHabitsUseCase в CallbackHandler

## Архитектурные принципы

✅ **SOLID**
- **S**ingle Responsibility: ShowHabitsUseCase отвечает только за показ привычек и их добавление
- **O**pen/Closed: Интерфейс Notifier открыт для расширения (новые реализации)
- **L**iskov: TelegramNotifier и DummyNotifier правильно реализуют Notifier
- **I**nterface Segregation: Интерфейсы маленькие и сфокусированные
- **D**ependency Inversion: Все зависимости внедряются через конструкторы

✅ **Clean Architecture**
- **Domain Layer** - Entity (User, Habit), Repository интерфейсы
- **Application Layer** - Use Cases, DTOs, Ports
- **Infrastructure Layer** - PostgreSQL, Telegram API
- **Delivery Layer** - Telegram API обработчики

✅ **Инкапсуляция**
- Все поля Entity приватные (lowercase)
- Публичные Read-only геттеры
- Сеттеры только для инициализации из БД
- Бизнес-логика скрыта внутри методов

## Поток выполнения

### 1. Пользователь пишет /start

```
Пользователь в Telegram: /start
            ↓
    main.go: startTelegramListener
            ↓
    telegram.CallbackHandler: HandleStartCommand()
            ↓
    daily.ShowHabitsUseCase: Execute()
            ↓
    Проверка пользователя в БД
            ↓
    Если не существует → создание нового User
            ↓
    Сохранение в БД (получение ID)
            ↓
    Отправка сообщения с inline-кнопками
            ↓
    Пользователь видит список привычек
```

### 2. Пользователь выбирает привычку

```
Пользователь нажимает кнопку
            ↓
    Telegram отправляет callback (habit:resistance)
            ↓
    telegram.CallbackHandler: HandleCallback()
            ↓
    telegram.CallbackHandler: handleHabitSelection()
            ↓
    daily.ShowHabitsUseCase: AddUserHabit()
            ↓
    Получение актуальных данных User из БД
            ↓
    Если User не существует → создание нового
            ↓
    Создание Habit в памяти
            ↓
    Сохранение Habit в БД
            ↓
    Отправка сообщения об успехе
            ↓
    Пользователь видит: ✅ Привычка добавлена!
```

## Структура БД

### Таблица users
```sql
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    telegram_id BIGINT UNIQUE NOT NULL,
    timezone VARCHAR(50) NOT NULL,
    created_at TIMESTAMP NOT NULL
);
```

### Таблица habits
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

## Запуск и тестирование

### Старт приложения
```bash
make start    # Поднять PostgreSQL и миграции
go run main.go # Запустить приложение
```

### Тестирование в Telegram
1. Откройте чат с @twoversion_bot
2. Отправьте `/start`
3. Выберите одну из предложенных привычек
4. Подтвердите успешное добавление

### Проверка данных в БД
```bash
psql -h localhost -p 5434 -U postgres -d habits_bot

# Посмотреть пользователей
SELECT * FROM users;

# Посмотреть привычки
SELECT * FROM habits;
```

## Файлы документации

- **FIRST_REQUEST.md** - Инструкции для первого запроса
- **EXAMPLES.md** - Примеры взаимодействия
- **ARCHITECTURE.md** - Общая архитектура (существует)
- **IMPLEMENTATION_SUMMARY.md** - Суммарная информация (существует)

## Принципы кодирования

✅ **Читаемость**
- Понятные имена переменных и функций
- Комментарии на русском (язык проекта)
- Логичная структура папок

✅ **Тестируемость**
- Dependency Injection для всех зависимостей
- Интерфейсы вместо конкретных реализаций
- Позволяет легко создавать mock'и для тестов

✅ **Масштабируемость**
- Новые привычки добавляются в массив DefaultHabits
- Новые команды добавляются в startTelegramListener
- Новые обработчики callback'ов добавляются в HandleCallback

✅ **Безопасность**
- Проверка формата callback'ов
- Валидация IDs
- Логирование всех операций

## Что дальше?

Возможные улучшения:
1. Добавить команду `/list` для просмотра текущих привычек
2. Добавить команду `/delete` для удаления привычки
3. Добавить команду `/stats` для просмотра статистики
4. Добавить напоминания о невыполненных привычках
5. Добавить реакции на вечерние чек-ины
6. Добавить историю выполнений с графиками
7. Написать unit-тесты для всех компонентов
8. Добавить обработку ошибок и retry logic

