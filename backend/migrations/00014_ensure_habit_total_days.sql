-- +goose Up
ALTER TABLE habits
    ADD COLUMN IF NOT EXISTS total_days INT NOT NULL DEFAULT 66;

-- +goose Down
ALTER TABLE habits DROP COLUMN IF EXISTS total_days;
