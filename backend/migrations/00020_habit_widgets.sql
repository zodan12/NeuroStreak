-- +goose Up
-- +goose StatementBegin

ALTER TABLE habits
    ADD COLUMN IF NOT EXISTS widget_config JSONB NOT NULL DEFAULT '{"kind":"none"}'::jsonb;

CREATE TABLE IF NOT EXISTS habit_daily_progress (
    habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    progress_date DATE NOT NULL,
    current_value INT NOT NULL DEFAULT 0,
    timer_started_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (habit_id, progress_date)
);

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

DROP TABLE IF EXISTS habit_daily_progress;
ALTER TABLE habits DROP COLUMN IF EXISTS widget_config;

-- +goose StatementEnd
