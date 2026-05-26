-- Очистка и тестовые данные для локальной разработки (DEV_TELEGRAM_ID=1)
BEGIN;

TRUNCATE TABLE
    daily_productivity,
    habit_history,
    pending_checkins,
    habits,
    users
RESTART IDENTITY CASCADE;

INSERT INTO users (telegram_id, timezone, first_name, last_name, username, photo_url)
VALUES (1, 'Europe/Moscow', 'Алекс', 'Тестов', 'dev_neuro', '');

INSERT INTO habits (id, user_id, title, description, created_at, archived, lives, last_update_date, last_completion_date)
VALUES
    ('a1000001-0001-4001-8001-000000000001', 1, 'Утренняя зарядка', '15 минут растяжки и лёгкие упражнения', NOW() - INTERVAL '45 days', false, 2, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
    ('a1000001-0001-4001-8001-000000000002', 1, 'Чтение', 'Минимум 20 страниц в день', NOW() - INTERVAL '40 days', false, 1, NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days'),
    ('a1000001-0001-4001-8001-000000000003', 1, 'Медитация', '10 минут дыхательных практик', NOW() - INTERVAL '35 days', false, 2, NOW() - INTERVAL '1 day', NOW() - INTERVAL '3 days'),
    ('a1000001-0001-4001-8001-000000000004', 1, 'Без сахара', 'Избегать сладкого после обеда', NOW() - INTERVAL '30 days', false, 0, NOW() - INTERVAL '5 days', NOW() - INTERVAL '5 days'),
    ('a1000001-0001-4001-8001-000000000005', 1, 'Прогулка', '8000 шагов или 40 минут на улице', NOW() - INTERVAL '25 days', false, 2, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
    ('a1000001-0001-4001-8001-000000000006', 1, 'Вода', '2 литра воды за день', NOW() - INTERVAL '20 days', false, 1, NOW() - INTERVAL '1 day', NOW() - INTERVAL '2 days'),
    ('a1000001-0001-4001-8001-000000000007', 1, 'Дневник', 'Записать 3 благодарности вечером', NOW() - INTERVAL '15 days', false, 2, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day');

-- История выполнений за последние ~50 дней (случайные дни)
INSERT INTO habit_history (habit_id, completed_at)
SELECT
    h.id,
    (CURRENT_DATE - gs.n) + TIME '09:00:00' + (random() * INTERVAL '10 hours')
FROM habits h
CROSS JOIN generate_series(0, 49) AS gs(n)
WHERE h.user_id = 1
  AND random() < 0.62
  AND NOT (h.title = 'Без сахара' AND random() < 0.35);

-- Продуктивность за ~70 дней
INSERT INTO daily_productivity (user_id, rating_date, score, created_at, updated_at)
SELECT
    1,
    CURRENT_DATE - gs.n,
    (3 + floor(random() * 8))::int,
    NOW(),
    NOW()
FROM generate_series(0, 69) AS gs(n)
WHERE random() < 0.88;

COMMIT;
