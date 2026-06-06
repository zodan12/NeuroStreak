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
    ('21109472-29a8-47a9-94e6-f16c5d8901ac', 1, 'Ежедневная планка', '', NOW() - INTERVAL '10 days', false, 2, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
    ('59206b29-3c13-4952-b589-9ac64e000eba', 1, 'Утренняя медитация', '', NOW() - INTERVAL '7 days', false, 2, NOW() - INTERVAL '1 day', NOW() - INTERVAL '2 days'),
    ('a1000001-0001-4001-8001-000000000001', 1, 'Спорт', '', NOW() - INTERVAL '56 days', false, 2, NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
    ('a1000001-0001-4001-8001-000000000002', 1, 'Медитация2', '', NOW() - INTERVAL '51 days', false, 1, NOW() - INTERVAL '2 days', NOW() - INTERVAL '3 days');

-- История выполнений за последние ~50 дней (случайные дни)
INSERT INTO habit_history (habit_id, completed_at)
SELECT
    h.id,
    (CURRENT_DATE - gs.n) + TIME '09:00:00' + (random() * INTERVAL '10 hours')
FROM habits h
CROSS JOIN generate_series(0, 49) AS gs(n)
WHERE h.user_id = 1
  AND random() < 0.62
  AND NOT (h.title = 'Медитация2' AND random() < 0.35);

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
