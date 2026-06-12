-- +goose Up
-- +goose StatementBegin

ALTER TABLE habits
    ADD COLUMN IF NOT EXISTS emoji TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS appearance JSONB NOT NULL DEFAULT '{"background":"aurora","palette":"cyan"}'::jsonb;

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

ALTER TABLE habits
    DROP COLUMN IF EXISTS emoji,
    DROP COLUMN IF EXISTS appearance;

-- +goose StatementEnd
