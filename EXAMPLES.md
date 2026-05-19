# Примеры использования бота

## 1. Команда /start

**Отправляете:**
```
/start
```

**Бот отвечает:**
```
👋 Добро пожаловать! Выбери привычку для добавления:

• 💪 Силовые тренировки / Resistance training (3–5 раз в неделю)
• 👟 8–10 тыс. шагов в день + прогулки после еды
• 🚴 Зона 2 кардио (спокойный бег/велосипед)
• 🍎 Отказ от сахара / ультра-обработанных продуктов
• 🥚 Высокобелковое питание (protein optimization)
```

С каждой привычкой есть inline-кнопка для выбора.

## 2. Выбор привычки

**Нажимаете на кнопку:**
```
💪 Силовые тренировки / Resistance training (3–5 раз в неделю)
```

**Бот отвечает:**
```
✅ Привычка успешно добавлена!
```

И в БД создается запись в таблице `habits` с:
- `id`: UUID привычки
- `user_id`: ID пользователя
- `title`: Название привычки
- `created_at`: Время создания
- `archived`: false
- `last_completion_date`: NULL

## 3. Проверка данных в БД

```sql
-- Посмотреть созданного пользователя
SELECT * FROM users WHERE telegram_id = 5526891299;

-- Посмотреть привычки пользователя
SELECT * FROM habits WHERE user_id = <user_id>;

-- Посмотреть историю выполнений
SELECT * FROM habit_history WHERE habit_id = <habit_id>;
```

## Структура Callback'ов

### Выбор привычки
```
Format: habit:HABIT_ID
Example: habit:resistance
```

### Ответ на вечерний чек-ин
```
Format: checkin:HABIT_ID:ANSWER
Example: checkin:550e8400-e29b-41d4-a716-446655440000:yes
```

## Полный цикл взаимодействия

```
┌─────────────┐
│   Пользователь отправляет /start   │
└──────┬──────┘
       │
       ▼
┌──────────────────────────────────────┐
│ HandleStartCommand()                 │
│ ↓                                    │
│ ShowHabitsUseCase.Execute()          │
│ ↓                                    │
│ Создаёт User (если нет)             │
│ ↓                                    │
│ Отправляет список привычек           │
└──────┬──────────────────────────────┘
       │
       │ Пользователь нажимает кнопку
       │ (habit:resistance)
       ▼
┌──────────────────────────────────────┐
│ HandleCallback()                     │
│ ↓                                    │
│ handleHabitSelection()               │
│ ↓                                    │
│ ShowHabitsUseCase.AddUserHabit()     │
│ ↓                                    │
│ Создаёт Habit в БД                   │
│ ↓                                    │
│ Отправляет подтверждение             │
└──────┬──────────────────────────────┘
       │
       ▼
┌──────────────────────────┐
│ ✅ Привычка добавлена!    │
└──────────────────────────┘
```

## Логирование

Все операции логируются:

```
time="2026-05-19T11:22:26+03:00" level=info msg="Habit bot backend - starting"
time="2026-05-19T11:22:26+03:00" level=info msg="Successfully connected to PostgreSQL"
time="2026-05-19T11:22:26+03:00" level=info msg="Authorized on account twoversion_bot"
time="2026-05-19T11:22:26+03:00" level=debug msg="Processing /start command from user 5526891299"
time="2026-05-19T11:22:26+03:00" level=debug msg="Processing callback from user 5526891299: habit:resistance"
time="2026-05-19T11:22:26+03:00" level=info msg="added habit 💪 Силовые тренировки / Resistance training (3–5 раз в неделю) for user 5526891299"
```

## Обработка ошибок

Если произойдёт ошибка:

**Пользователь видит:**
```
❌ Ошибка при добавлении привычки. Попробуйте позже.
```

**В логах:**
```
time="2026-05-19T11:22:26+03:00" level=error msg="failed to add habit: user not found"
time="2026-05-19T11:22:26+03:00" level=error msg="callback handler error: user not found"
```

