-- +goose Up
-- +goose StatementBegin

ALTER TABLE habits
    ADD COLUMN IF NOT EXISTS total_days INT NOT NULL DEFAULT 66
        CHECK (total_days >= 1 AND total_days <= 365);

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

ALTER TABLE habits DROP COLUMN IF EXISTS total_days;

-- +goose StatementEnd
