package database

import (
	"database/sql"
	"time"

	"v2/internal/domain/entity"
	"v2/internal/domain/repository"
	"v2/internal/domain/valueobject"
	pkger "v2/internal/pkg/errors"
	pkglog "v2/internal/pkg/log"
)

type PostgresHabitRepository struct {
	db *sql.DB
}

func NewPostgresHabitRepository(db *sql.DB) *PostgresHabitRepository {
	return &PostgresHabitRepository{db: db}
}

func (r *PostgresHabitRepository) Create(h *entity.Habit) error {
	_, err := r.db.Exec(
		`INSERT INTO habits (id, user_id, title, created_at, archived, lives, last_update_date, last_completion_date)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
		string(h.ID()), h.UserID(), h.Title(), h.CreatedAt(), h.IsArchived(), h.Lives().Count, h.Lives().LastUpdateDate, h.LastCompletionDate(),
	)
	if err != nil {
		pkglog.L.Errorf("failed to create habit: %v", err)
		return pkger.NewRepository("insert failed: %v", err)
	}
	return nil
}

func (r *PostgresHabitRepository) GetByID(id valueobject.HabitID) (*entity.Habit, error) {
	row := r.db.QueryRow(
		`SELECT id, user_id, title, created_at, archived, lives, last_update_date, last_completion_date
		 FROM habits WHERE id = $1`,
		string(id),
	)

	var habitID valueobject.HabitID
	var userID int64
	var title string
	var createdAt time.Time
	var archived bool
	var livesCount int
	var lastUpdateDate time.Time
	var lastCompletionDate sql.NullTime

	err := row.Scan(&habitID, &userID, &title, &createdAt, &archived, &livesCount, &lastUpdateDate, &lastCompletionDate)
	if err == sql.ErrNoRows {
		return nil, pkger.NewNotFound("habit not found")
	}
	if err != nil {
		pkglog.L.Errorf("failed to get habit: %v", err)
		return nil, pkger.NewRepository("query failed: %v", err)
	}

	// Восстанавливаем объект Habit
	h, err := entity.NewHabit(userID, title, createdAt)
	if err != nil {
		pkglog.L.Errorf("failed to create habit object: %v", err)
		return nil, pkger.NewRepository("object creation failed: %v", err)
	}

	// Устанавливаем дополнительные поля через setters
	h.SetArchived(archived)
	lives, _ := valueobject.NewLives(livesCount, lastUpdateDate)
	h.SetLives(lives)
	if lastCompletionDate.Valid {
		h.SetLastCompletionDate(&lastCompletionDate.Time)
	}

	// Загружаем историю выполнений
	history, _ := r.loadHistory(id)
	for _, t := range history {
		h.AppendToHistory(t)
	}

	return h, nil
}

func (r *PostgresHabitRepository) ExistsByUserAndTitle(userID int64, title string) (bool, error) {
	var exists bool
	err := r.db.QueryRow(
		`SELECT EXISTS(
			SELECT 1 FROM habits
			WHERE user_id = $1 AND LOWER(TRIM(title)) = LOWER(TRIM($2)) AND archived = false
		)`,
		userID, title,
	).Scan(&exists)
	if err != nil {
		pkglog.L.Errorf("failed to check habit title: %v", err)
		return false, pkger.NewRepository("query failed: %v", err)
	}
	return exists, nil
}

func (r *PostgresHabitRepository) ListByUser(userID int64, includeArchived bool) ([]*entity.Habit, error) {
	var rows *sql.Rows
	var err error

	if includeArchived {
		rows, err = r.db.Query(
			`SELECT id, user_id, title, created_at, archived, lives, last_update_date, last_completion_date
			 FROM habits WHERE user_id = $1`,
			userID,
		)
	} else {
		rows, err = r.db.Query(
			`SELECT id, user_id, title, created_at, archived, lives, last_update_date, last_completion_date
			 FROM habits WHERE user_id = $1 AND archived = false`,
			userID,
		)
	}

	if err != nil {
		pkglog.L.Errorf("failed to list habits: %v", err)
		return nil, pkger.NewRepository("query failed: %v", err)
	}
	defer rows.Close()

	var habits []*entity.Habit
	for rows.Next() {
		var habitID valueobject.HabitID
		var hUserID int64
		var title string
		var createdAt time.Time
		var archived bool
		var livesCount int
		var lastUpdateDate time.Time
		var lastCompletionDate sql.NullTime

		if err := rows.Scan(&habitID, &hUserID, &title, &createdAt, &archived, &livesCount, &lastUpdateDate, &lastCompletionDate); err != nil {
			pkglog.L.Errorf("failed to scan habit row: %v", err)
			return nil, pkger.NewRepository("scan failed: %v", err)
		}

		// Восстанавливаем объект Habit
		h, err := entity.NewHabit(hUserID, title, createdAt)
		if err != nil {
			pkglog.L.Errorf("failed to create habit object: %v", err)
			continue
		}

		h.SetArchived(archived)
		lives, _ := valueobject.NewLives(livesCount, lastUpdateDate)
		h.SetLives(lives)
		if lastCompletionDate.Valid {
			h.SetLastCompletionDate(&lastCompletionDate.Time)
		}

		history, _ := r.loadHistory(habitID)
		for _, t := range history {
			h.AppendToHistory(t)
		}

		habits = append(habits, h)
	}
	if err := rows.Err(); err != nil {
		pkglog.L.Errorf("error iterating habit rows: %v", err)
		return nil, pkger.NewRepository("iteration failed: %v", err)
	}
	return habits, nil
}

func (r *PostgresHabitRepository) Update(h *entity.Habit) error {
	_, err := r.db.Exec(
		`UPDATE habits SET user_id = $1, title = $2, archived = $3, lives = $4, last_update_date = $5, last_completion_date = $6
		 WHERE id = $7`,
		h.UserID(), h.Title(), h.IsArchived(), h.Lives().Count, h.Lives().LastUpdateDate, h.LastCompletionDate(), string(h.ID()),
	)
	if err != nil {
		pkglog.L.Errorf("failed to update habit: %v", err)
		return pkger.NewRepository("update failed: %v", err)
	}
	return nil
}

func (r *PostgresHabitRepository) Archive(id valueobject.HabitID) error {
	_, err := r.db.Exec("UPDATE habits SET archived = true WHERE id = $1", string(id))
	if err != nil {
		pkglog.L.Errorf("failed to archive habit: %v", err)
		return pkger.NewRepository("update failed: %v", err)
	}
	return nil
}

func (r *PostgresHabitRepository) AppendHistory(id valueobject.HabitID, t time.Time) error {
	_, err := r.db.Exec(
		"INSERT INTO habit_history (habit_id, completed_at) VALUES ($1, $2)",
		string(id), t.UTC(),
	)
	if err != nil {
		pkglog.L.Errorf("failed to append history: %v", err)
		return pkger.NewRepository("insert failed: %v", err)
	}
	return nil
}

func (r *PostgresHabitRepository) CreatePendingCheckin(habitID valueobject.HabitID, userID int64, dueAt time.Time) error {
	_, err := r.db.Exec(
		"INSERT INTO pending_checkins (habit_id, user_id, sent_at, due_at) VALUES ($1, $2, $3, $4)",
		string(habitID), userID, time.Now().UTC(), dueAt.UTC(),
	)
	if err != nil {
		pkglog.L.Errorf("failed to create pending checkin: %v", err)
		return pkger.NewRepository("insert failed: %v", err)
	}
	return nil
}

func (r *PostgresHabitRepository) ListPendingCheckinsDue(before time.Time) ([]repository.PendingCheckin, error) {
	rows, err := r.db.Query(
		"SELECT habit_id, user_id, sent_at, due_at FROM pending_checkins WHERE due_at <= $1",
		before.UTC(),
	)
	if err != nil {
		pkglog.L.Errorf("failed to list pending checkins: %v", err)
		return nil, pkger.NewRepository("query failed: %v", err)
	}
	defer rows.Close()

	var pendings []repository.PendingCheckin
	for rows.Next() {
		var p repository.PendingCheckin
		var habitIDStr string
		if err := rows.Scan(&habitIDStr, &p.UserID, &p.SentAt, &p.DueAt); err != nil {
			pkglog.L.Errorf("failed to scan pending row: %v", err)
			return nil, pkger.NewRepository("scan failed: %v", err)
		}
		p.HabitID = valueobject.HabitID(habitIDStr)
		pendings = append(pendings, p)
	}

	if err := rows.Err(); err != nil {
		pkglog.L.Errorf("error iterating pending rows: %v", err)
		return nil, pkger.NewRepository("iteration failed: %v", err)
	}

	return pendings, nil
}

func (r *PostgresHabitRepository) DeletePendingCheckin(habitID valueobject.HabitID) error {
	_, err := r.db.Exec("DELETE FROM pending_checkins WHERE habit_id = $1", string(habitID))
	if err != nil {
		pkglog.L.Errorf("failed to delete pending checkin: %v", err)
		return pkger.NewRepository("delete failed: %v", err)
	}
	return nil
}

// loadHistory загружает историю выполнений привычки
func (r *PostgresHabitRepository) loadHistory(habitID valueobject.HabitID) ([]time.Time, error) {
	rows, err := r.db.Query(
		"SELECT completed_at FROM habit_history WHERE habit_id = $1 ORDER BY completed_at ASC",
		string(habitID),
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var history []time.Time
	for rows.Next() {
		var t time.Time
		if err := rows.Scan(&t); err != nil {
			return nil, err
		}
		history = append(history, t)
	}
	return history, nil
}
