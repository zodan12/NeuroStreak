package database

import (
	"database/sql"
	"fmt"
	"os"
	"path/filepath"

	"github.com/pressly/goose/v3"
)

// RunMigrations применяет pending SQL-миграции из каталога migrations.
func RunMigrations(db *sql.DB) error {
	dir, err := findMigrationsDir()
	if err != nil {
		return err
	}
	if err := goose.SetDialect("postgres"); err != nil {
		return err
	}
	if err := goose.Up(db, dir); err != nil {
		return fmt.Errorf("goose up: %w", err)
	}
	if err := ensureProductivityTable(db); err != nil {
		return err
	}
	return nil
}

// ensureProductivityTable — страховка, если goose-версия есть, а таблицы нет (другой порт/БД).
func ensureProductivityTable(db *sql.DB) error {
	_, err := db.Exec(`
		CREATE TABLE IF NOT EXISTS daily_productivity (
			id BIGSERIAL PRIMARY KEY,
			user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			rating_date DATE NOT NULL,
			score INT NOT NULL CHECK (score >= 1 AND score <= 10),
			created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
			updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
			UNIQUE (user_id, rating_date)
		);
		CREATE INDEX IF NOT EXISTS idx_daily_productivity_user_date
			ON daily_productivity (user_id, rating_date DESC);
	`)
	return err
}

func findMigrationsDir() (string, error) {
	candidates := []string{
		"migrations",
		filepath.Join("backend", "migrations"),
	}
	for _, c := range candidates {
		if st, err := os.Stat(c); err == nil && st.IsDir() {
			return filepath.Abs(c)
		}
	}
	return "", fmt.Errorf("migrations directory not found")
}
