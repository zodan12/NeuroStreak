-- +goose Up
-- +goose StatementBegin

CREATE TABLE IF NOT EXISTS pending_checkins (
    id BIGSERIAL PRIMARY KEY,
    habit_id UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sent_at TIMESTAMP WITH TIME ZONE NOT NULL,
    due_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pending_checkins_due_at ON pending_checkins(due_at);
CREATE INDEX IF NOT EXISTS idx_pending_checkins_user_id ON pending_checkins(user_id);

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

DROP INDEX IF EXISTS idx_pending_checkins_user_id;
DROP INDEX IF EXISTS idx_pending_checkins_due_at;
DROP TABLE IF EXISTS pending_checkins;

-- +goose StatementEnd

