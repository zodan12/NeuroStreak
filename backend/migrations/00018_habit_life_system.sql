-- +goose Up
-- +goose StatementBegin

CREATE TABLE IF NOT EXISTS habit_life_evaluations (
    habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    eval_date DATE NOT NULL,
    burned BOOLEAN NOT NULL DEFAULT false,
    PRIMARY KEY (habit_id, eval_date)
);

CREATE TABLE IF NOT EXISTS habit_life_alerts (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    habit_title TEXT NOT NULL,
    missed_date DATE NOT NULL,
    lives_left INT NOT NULL,
    restore_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    dismissed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_habit_life_alerts_user_unread
    ON habit_life_alerts (user_id)
    WHERE dismissed_at IS NULL;

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

DROP INDEX IF EXISTS idx_habit_life_alerts_user_unread;
DROP TABLE IF EXISTS habit_life_alerts;
DROP TABLE IF EXISTS habit_life_evaluations;

-- +goose StatementEnd
