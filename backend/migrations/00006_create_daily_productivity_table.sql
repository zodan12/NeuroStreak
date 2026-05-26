-- +goose Up
-- +goose StatementBegin

CREATE TABLE IF NOT EXISTS daily_productivity (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating_date DATE NOT NULL,
    score INT NOT NULL CHECK (score >= 1 AND score <= 10),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, rating_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_productivity_user_date
    ON daily_productivity (user_id, rating_date DESC);

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

DROP INDEX IF EXISTS idx_daily_productivity_user_date;
DROP TABLE IF EXISTS daily_productivity;

-- +goose StatementEnd
