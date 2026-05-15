package database

import (
	"database/sql"
	"fmt"

	_ "github.com/lib/pq"
	pkglog "v2/internal/pkg/log"
	pkger "v2/internal/pkg/errors"
)

// NewPostgresDB создаёт подключение к PostgreSQL
func NewPostgresDB(host, port, user, password, dbname string) (*sql.DB, error) {
	dsn := fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=disable",
		host, port, user, password, dbname)
	
	db, err := sql.Open("postgres", dsn)
	if err != nil {
		pkglog.L.Errorf("failed to open postgres connection: %v", err)
		return nil, pkger.NewRepository("postgres open failed: %v", err)
	}

	if err := db.Ping(); err != nil {
		pkglog.L.Errorf("failed to ping postgres: %v", err)
		return nil, pkger.NewRepository("postgres ping failed: %v", err)
	}

	pkglog.L.Info("Successfully connected to PostgreSQL")
	return db, nil
}

