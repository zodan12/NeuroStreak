-- +goose Up
-- +goose StatementBegin

ALTER TABLE habits
    ADD COLUMN IF NOT EXISTS recurrence JSONB NOT NULL DEFAULT '{"kind":"daily"}'::jsonb;

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

ALTER TABLE habits DROP COLUMN IF EXISTS recurrence;

-- +goose StatementEnd
