-- +goose Up
-- +goose StatementBegin

CREATE TABLE IF NOT EXISTS habits (
    id UUID PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    archived BOOLEAN NOT NULL DEFAULT false,
    lives INT NOT NULL DEFAULT 2 CHECK (lives >= 0 AND lives <= 2),
    last_update_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_completion_date TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_habits_user_id ON habits(user_id);
CREATE INDEX IF NOT EXISTS idx_habits_archived ON habits(archived);

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

DROP INDEX IF EXISTS idx_habits_archived;
DROP INDEX IF EXISTS idx_habits_user_id;
DROP TABLE IF EXISTS habits;

-- +goose StatementEnd

