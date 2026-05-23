-- +goose Up
-- +goose StatementBegin

CREATE TABLE IF NOT EXISTS habit_history (
    id BIGSERIAL PRIMARY KEY,
    habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    completed_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_habit_history_habit_id ON habit_history(habit_id);
CREATE INDEX IF NOT EXISTS idx_habit_history_completed_at ON habit_history(completed_at);

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

DROP INDEX IF EXISTS idx_habit_history_completed_at;
DROP INDEX IF EXISTS idx_habit_history_habit_id;
DROP TABLE IF EXISTS habit_history;

-- +goose StatementEnd

