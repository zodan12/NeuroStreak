-- +goose Up
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS auto_theme_enabled BOOLEAN NOT NULL DEFAULT true;

-- +goose Down
SELECT 1;
