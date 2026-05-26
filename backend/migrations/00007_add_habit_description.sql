-- +goose Up
-- +goose StatementBegin

ALTER TABLE habits
    ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

ALTER TABLE habits DROP COLUMN IF EXISTS description;

-- +goose StatementEnd
