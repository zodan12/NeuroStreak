package database

import (
	"database/sql"
	"time"
	"v2/internal/domain/entity"
	pkger "v2/internal/pkg/errors"
	pkglog "v2/internal/pkg/log"
)

type PostgresUserRepository struct {
	db *sql.DB
}

func NewPostgresUserRepository(db *sql.DB) *PostgresUserRepository {
	return &PostgresUserRepository{db: db}
}

func (r *PostgresUserRepository) GetByTelegramID(telegramID int64) (*entity.User, error) {
	row := r.db.QueryRow(
		"SELECT id, telegram_id, timezone, created_at FROM users WHERE telegram_id = $1",
		telegramID,
	)

	var id int64
	var tid int64
	var tz string
	var ca time.Time
	err := row.Scan(&id, &tid, &tz, &ca)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		pkglog.L.Errorf("failed to get user by telegram_id: %v", err)
		return nil, pkger.NewRepository("query failed: %v", err)
	}
	u := entity.NewUser(tid, tz)
	u.SetID(id)
	u.SetCreatedAt(ca)
	return u, nil
}

func (r *PostgresUserRepository) Save(user *entity.User) error {
	if user.ID() == 0 {
		// Вставляем новую запись
		var newID int64
		err := r.db.QueryRow(
			"INSERT INTO users (telegram_id, timezone, created_at) VALUES ($1, $2, $3) RETURNING id",
			user.TelegramID(), user.Timezone(), user.CreatedAt(),
		).Scan(&newID)
		if err != nil {
			pkglog.L.Errorf("failed to insert user: %v", err)
			return pkger.NewRepository("insert failed: %v", err)
		}
		user.SetID(newID)
		return nil
	}

	// Обновляем существующую запись
	_, err := r.db.Exec(
		"UPDATE users SET telegram_id = $1, timezone = $2 WHERE id = $3",
		user.TelegramID(), user.Timezone(), user.ID(),
	)
	if err != nil {
		pkglog.L.Errorf("failed to update user: %v", err)
		return pkger.NewRepository("update failed: %v", err)
	}
	return nil
}

func (r *PostgresUserRepository) ListAll() ([]*entity.User, error) {
	rows, err := r.db.Query("SELECT id, telegram_id, timezone, created_at FROM users")
	if err != nil {
		pkglog.L.Errorf("failed to list users: %v", err)
		return nil, pkger.NewRepository("query failed: %v", err)
	}
	defer rows.Close()

	var users []*entity.User
	for rows.Next() {
		var id int64
		var tid int64
		var tz string
		var ca time.Time
		if err := rows.Scan(&id, &tid, &tz, &ca); err != nil {
			pkglog.L.Errorf("failed to scan user row: %v", err)
			return nil, pkger.NewRepository("scan failed: %v", err)
		}
		u := entity.NewUser(tid, tz)
		u.SetID(id)
		u.SetCreatedAt(ca)
		users = append(users, u)
	}
	if err := rows.Err(); err != nil {
		pkglog.L.Errorf("error iterating user rows: %v", err)
		return nil, pkger.NewRepository("iteration failed: %v", err)
	}
	return users, nil
}
