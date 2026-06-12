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
	recurrenceJSON, err := h.Recurrence().ToJSON()
	if err != nil {
		return pkger.NewRepository("marshal recurrence: %v", err)
	}
	widgetConfigJSON, err := h.WidgetConfig().ToJSON()
	if err != nil {
		return pkger.NewRepository("marshal widget config: %v", err)
	}
	_, err = r.db.Exec(
		`INSERT INTO habits (id, user_id, title, description, total_days, recurrence, widget_config, created_at, archived, lives, last_update_date, last_completion_date)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
		string(h.ID()), h.UserID(), h.Title(), h.Description(), h.TotalDays(), recurrenceJSON, widgetConfigJSON, h.CreatedAt(), h.IsArchived(),
		h.Lives().Count, h.Lives().LastUpdateDate, h.LastCompletionDate(),
	)
	if err != nil {
		pkglog.L.Errorf("failed to create habit: %v", err)
		return pkger.NewRepository("insert failed: %v", err)
	}
	return nil
}

func (r *PostgresHabitRepository) GetByID(id valueobject.HabitID) (*entity.Habit, error) {
	row := r.db.QueryRow(
		`SELECT `+habitSelectCols+` FROM habits WHERE id = $1`,
		string(id),
	)
	history, _ := r.loadHistory(id)
	h, err := scanHabitRow(row, history)
	if err != nil {
		pkglog.L.Errorf("failed to get habit: %v", err)
	}
	return h, err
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
			`SELECT `+habitSelectCols+` FROM habits WHERE user_id = $1`,
			userID,
		)
	} else {
		rows, err = r.db.Query(
			`SELECT `+habitSelectCols+` FROM habits WHERE user_id = $1 AND archived = false`,
			userID,
		)
	}

	if err != nil {
		pkglog.L.Errorf("failed to list habits: %v", err)
		return nil, pkger.NewRepository("query failed: %v", err)
	}
	defer rows.Close()

	habits, err := scanHabitRows(rows, r.loadHistory)
	if err != nil {
		pkglog.L.Errorf("error iterating habit rows: %v", err)
		return nil, err
	}
	return habits, nil
}

func (r *PostgresHabitRepository) Update(h *entity.Habit) error {
	widgetConfigJSON, err := h.WidgetConfig().ToJSON()
	if err != nil {
		return pkger.NewRepository("marshal widget config: %v", err)
	}
	_, err = r.db.Exec(
		`UPDATE habits SET user_id = $1, title = $2, description = $3, archived = $4, lives = $5, last_update_date = $6, last_completion_date = $7, widget_config = $8
		 WHERE id = $9`,
		h.UserID(), h.Title(), h.Description(), h.IsArchived(), h.Lives().Count, h.Lives().LastUpdateDate, h.LastCompletionDate(), widgetConfigJSON, string(h.ID()),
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

func (r *PostgresHabitRepository) Delete(id valueobject.HabitID, userID int64) error {
	res, err := r.db.Exec("DELETE FROM habits WHERE id = $1 AND user_id = $2", string(id), userID)
	if err != nil {
		pkglog.L.Errorf("failed to delete habit: %v", err)
		return pkger.NewRepository("delete failed: %v", err)
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return pkger.NewNotFound("habit not found")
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

func (r *PostgresHabitRepository) DeleteHistoryBetween(id valueobject.HabitID, from, to time.Time) error {
	_, err := r.db.Exec(
		`DELETE FROM habit_history WHERE habit_id = $1 AND completed_at >= $2 AND completed_at < $3`,
		string(id), from.UTC(), to.UTC(),
	)
	if err != nil {
		pkglog.L.Errorf("failed to delete habit history: %v", err)
		return pkger.NewRepository("delete failed: %v", err)
	}
	return nil
}

func (r *PostgresHabitRepository) GetWidgetProgress(id valueobject.HabitID, date time.Time) (*entity.HabitWidgetProgress, error) {
	row := r.db.QueryRow(
		`SELECT current_value, timer_started_at, updated_at
		 FROM habit_daily_progress
		 WHERE habit_id = $1 AND progress_date = $2::date`,
		string(id), date.Format("2006-01-02"),
	)
	var currentValue int
	var timerStartedAt sql.NullTime
	var updatedAt time.Time
	if err := row.Scan(&currentValue, &timerStartedAt, &updatedAt); err != nil {
		if err == sql.ErrNoRows {
			return nil, nil
		}
		return nil, pkger.NewRepository("load widget progress failed: %v", err)
	}
	var started *time.Time
	if timerStartedAt.Valid {
		t := timerStartedAt.Time.UTC()
		started = &t
	}
	return entity.RehydrateHabitWidgetProgress(string(id), date, currentValue, started, updatedAt), nil
}

func (r *PostgresHabitRepository) UpsertWidgetProgress(progress *entity.HabitWidgetProgress) error {
	if progress == nil {
		return nil
	}
	_, err := r.db.Exec(
		`INSERT INTO habit_daily_progress (habit_id, progress_date, current_value, timer_started_at, updated_at)
		 VALUES ($1, $2::date, $3, $4, $5)
		 ON CONFLICT (habit_id, progress_date)
		 DO UPDATE SET current_value = EXCLUDED.current_value,
		               timer_started_at = EXCLUDED.timer_started_at,
		               updated_at = EXCLUDED.updated_at`,
		progress.HabitID(),
		progress.ProgressDate().Format("2006-01-02"),
		progress.CurrentValue(),
		progress.TimerStartedAt(),
		progress.UpdatedAt(),
	)
	if err != nil {
		return pkger.NewRepository("upsert widget progress failed: %v", err)
	}
	return nil
}

func (r *PostgresHabitRepository) DeleteWidgetProgress(id valueobject.HabitID, date time.Time) error {
	_, err := r.db.Exec(
		`DELETE FROM habit_daily_progress WHERE habit_id = $1 AND progress_date = $2::date`,
		string(id), date.Format("2006-01-02"),
	)
	if err != nil {
		return pkger.NewRepository("delete widget progress failed: %v", err)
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

func (r *PostgresHabitRepository) HasOpenPendingCheckin(habitID valueobject.HabitID, now time.Time) (bool, error) {
	var exists bool
	err := r.db.QueryRow(
		`SELECT EXISTS(
			SELECT 1 FROM pending_checkins
			WHERE habit_id = $1 AND due_at > $2
		)`,
		string(habitID), now.UTC(),
	).Scan(&exists)
	if err != nil {
		pkglog.L.Errorf("failed to check open pending checkin: %v", err)
		return false, pkger.NewRepository("query failed: %v", err)
	}
	return exists, nil
}

func (r *PostgresHabitRepository) ListPendingCheckinsDue(before time.Time) ([]repository.PendingCheckin, error) {
	rows, err := r.db.Query(
		"SELECT id, habit_id, user_id, sent_at, due_at FROM pending_checkins WHERE due_at <= $1 ORDER BY id",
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
		if err := rows.Scan(&p.ID, &habitIDStr, &p.UserID, &p.SentAt, &p.DueAt); err != nil {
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

func (r *PostgresHabitRepository) DeletePendingCheckinByID(id int64) error {
	_, err := r.db.Exec("DELETE FROM pending_checkins WHERE id = $1", id)
	if err != nil {
		pkglog.L.Errorf("failed to delete pending checkin by id: %v", err)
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

func (r *PostgresHabitRepository) HasLifeEvaluation(habitID valueobject.HabitID, date time.Time) (bool, error) {
	var exists bool
	err := r.db.QueryRow(
		`SELECT EXISTS(SELECT 1 FROM habit_life_evaluations WHERE habit_id = $1 AND eval_date = $2::date)`,
		string(habitID), date.Format("2006-01-02"),
	).Scan(&exists)
	if err != nil {
		return false, pkger.NewRepository("life evaluation check failed: %v", err)
	}
	return exists, nil
}

func (r *PostgresHabitRepository) RecordLifeEvaluation(habitID valueobject.HabitID, date time.Time, burned bool) error {
	_, err := r.db.Exec(
		`INSERT INTO habit_life_evaluations (habit_id, eval_date, burned) VALUES ($1, $2::date, $3)
		 ON CONFLICT (habit_id, eval_date) DO NOTHING`,
		string(habitID), date.Format("2006-01-02"), burned,
	)
	if err != nil {
		return pkger.NewRepository("record life evaluation failed: %v", err)
	}
	return nil
}

func (r *PostgresHabitRepository) CreateLifeAlert(alert repository.LifeAlert) (int64, error) {
	var id int64
	err := r.db.QueryRow(
		`INSERT INTO habit_life_alerts (user_id, habit_id, habit_title, missed_date, lives_left, restore_at, created_at)
		 VALUES ($1, $2, $3, $4::date, $5, $6, $7) RETURNING id`,
		alert.UserID, string(alert.HabitID), alert.HabitTitle,
		alert.MissedDate.Format("2006-01-02"), alert.LivesLeft, alert.RestoreAt, alert.CreatedAt,
	).Scan(&id)
	if err != nil {
		return 0, pkger.NewRepository("create life alert failed: %v", err)
	}
	return id, nil
}

func (r *PostgresHabitRepository) ListUnreadLifeAlerts(userID int64) ([]repository.LifeAlert, error) {
	rows, err := r.db.Query(
		`SELECT id, user_id, habit_id, habit_title, missed_date, lives_left, restore_at, created_at
		 FROM habit_life_alerts WHERE user_id = $1 AND dismissed_at IS NULL ORDER BY created_at ASC`,
		userID,
	)
	if err != nil {
		return nil, pkger.NewRepository("list life alerts failed: %v", err)
	}
	defer rows.Close()

	var out []repository.LifeAlert
	for rows.Next() {
		var a repository.LifeAlert
		var habitID string
		if err := rows.Scan(&a.ID, &a.UserID, &habitID, &a.HabitTitle, &a.MissedDate, &a.LivesLeft, &a.RestoreAt, &a.CreatedAt); err != nil {
			return nil, pkger.NewRepository("scan life alert failed: %v", err)
		}
		a.HabitID = valueobject.HabitID(habitID)
		out = append(out, a)
	}
	return out, rows.Err()
}

func (r *PostgresHabitRepository) DismissLifeAlerts(userID int64, ids []int64) error {
	if len(ids) == 0 {
		return nil
	}
	for _, id := range ids {
		_, err := r.db.Exec(
			`UPDATE habit_life_alerts SET dismissed_at = CURRENT_TIMESTAMP
			 WHERE id = $1 AND user_id = $2 AND dismissed_at IS NULL`,
			id, userID,
		)
		if err != nil {
			return pkger.NewRepository("dismiss life alert failed: %v", err)
		}
	}
	return nil
}
