-- +goose Up
-- +goose StatementBegin

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS first_name VARCHAR(255) NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS last_name VARCHAR(255) NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS username VARCHAR(255) NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS photo_url TEXT NOT NULL DEFAULT '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_habits_user_title_active
    ON habits (user_id, LOWER(TRIM(title)))
    WHERE archived = false;

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

DROP INDEX IF EXISTS idx_habits_user_title_active;

ALTER TABLE users
    DROP COLUMN IF EXISTS photo_url,
    DROP COLUMN IF EXISTS username,
    DROP COLUMN IF EXISTS last_name,
    DROP COLUMN IF EXISTS first_name;

-- +goose StatementEnd
