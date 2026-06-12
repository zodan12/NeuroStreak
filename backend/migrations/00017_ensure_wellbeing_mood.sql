-- +goose Up
-- +goose StatementBegin

ALTER TABLE daily_productivity
    ADD COLUMN IF NOT EXISTS wellbeing_score INT CHECK (wellbeing_score IS NULL OR (wellbeing_score >= 1 AND wellbeing_score <= 5)),
    ADD COLUMN IF NOT EXISTS mood_score INT CHECK (mood_score IS NULL OR (mood_score >= 1 AND mood_score <= 5));

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

-- Колонки могут использоваться — down не удаляем.
-- +goose StatementEnd
