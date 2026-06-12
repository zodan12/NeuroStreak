package database

import (
	"database/sql"
	"time"

	"v2/internal/domain/entity"
	"v2/internal/domain/valueobject"
	pkger "v2/internal/pkg/errors"
	pkglog "v2/internal/pkg/log"
)

type PostgresProductivityRepository struct {
	db *sql.DB
}

func NewPostgresProductivityRepository(db *sql.DB) *PostgresProductivityRepository {
	return &PostgresProductivityRepository{db: db}
}

func (r *PostgresProductivityRepository) Upsert(p *entity.DailyProductivity) error {
	date := p.RatingDate().Format("2006-01-02")
	var id int64
	err := r.db.QueryRow(
		`INSERT INTO daily_productivity (user_id, rating_date, score, wellbeing_score, mood_score, created_at, updated_at)
		 VALUES ($1, $2::date, $3, $4, $5, $6, $7)
		 ON CONFLICT (user_id, rating_date) DO UPDATE
		 SET score = EXCLUDED.score,
		     wellbeing_score = EXCLUDED.wellbeing_score,
		     mood_score = EXCLUDED.mood_score,
		     updated_at = EXCLUDED.updated_at
		 RETURNING id`,
		p.UserID(), date, p.Score().Int(), intPtrOrNil(p.Wellbeing()), intPtrOrNil(p.Mood()), p.CreatedAt(), p.UpdatedAt(),
	).Scan(&id)
	if err != nil {
		pkglog.L.Errorf("failed to upsert productivity: %v", err)
		return pkger.NewRepository("upsert failed: %v", err)
	}
	p.SetID(id)
	return nil
}

func (r *PostgresProductivityRepository) GetByUserAndDate(userID int64, date time.Time) (*entity.DailyProductivity, error) {
	row := r.db.QueryRow(
		`SELECT id, user_id, rating_date, score, wellbeing_score, mood_score, created_at, updated_at
		 FROM daily_productivity WHERE user_id = $1 AND rating_date = $2::date`,
		userID, date.Format("2006-01-02"),
	)
	return scanProductivity(row)
}

func (r *PostgresProductivityRepository) ListByUserAndDateRange(userID int64, from, to time.Time) ([]*entity.DailyProductivity, error) {
	rows, err := r.db.Query(
		`SELECT id, user_id, rating_date, score, wellbeing_score, mood_score, created_at, updated_at
		 FROM daily_productivity
		 WHERE user_id = $1 AND rating_date >= $2::date AND rating_date <= $3::date
		 ORDER BY rating_date ASC`,
		userID, from.Format("2006-01-02"), to.Format("2006-01-02"),
	)
	if err != nil {
		pkglog.L.Errorf("failed to list productivity: %v", err)
		return nil, pkger.NewRepository("query failed: %v", err)
	}
	defer rows.Close()

	var list []*entity.DailyProductivity
	for rows.Next() {
		p, err := scanProductivityRow(rows)
		if err != nil {
			return nil, err
		}
		list = append(list, p)
	}
	return list, rows.Err()
}

func (r *PostgresProductivityRepository) DeleteOlderThanForUser(userID int64, before time.Time) error {
	_, err := r.db.Exec(
		`DELETE FROM daily_productivity WHERE user_id = $1 AND rating_date < $2::date`,
		userID, before.Format("2006-01-02"),
	)
	if err != nil {
		pkglog.L.Errorf("failed to purge old productivity: %v", err)
		return pkger.NewRepository("delete failed: %v", err)
	}
	return nil
}

func scanProductivity(row *sql.Row) (*entity.DailyProductivity, error) {
	var id, userID int64
	var ratingDate time.Time
	var score int
	var wellbeing, mood sql.NullInt64
	var createdAt, updatedAt time.Time
	err := row.Scan(&id, &userID, &ratingDate, &score, &wellbeing, &mood, &createdAt, &updatedAt)
	if err == sql.ErrNoRows {
		return nil, nil
	}
	if err != nil {
		return nil, pkger.NewRepository("scan failed: %v", err)
	}
	sc, _ := valueobject.NewProductivityScore(score)
	return entity.RehydrateDailyProductivity(id, userID, ratingDate, sc, nullIntPtr(wellbeing), nullIntPtr(mood), createdAt, updatedAt), nil
}

func scanProductivityRow(rows *sql.Rows) (*entity.DailyProductivity, error) {
	var id, userID int64
	var ratingDate time.Time
	var score int
	var wellbeing, mood sql.NullInt64
	var createdAt, updatedAt time.Time
	if err := rows.Scan(&id, &userID, &ratingDate, &score, &wellbeing, &mood, &createdAt, &updatedAt); err != nil {
		return nil, pkger.NewRepository("scan failed: %v", err)
	}
	sc, _ := valueobject.NewProductivityScore(score)
	return entity.RehydrateDailyProductivity(id, userID, ratingDate, sc, nullIntPtr(wellbeing), nullIntPtr(mood), createdAt, updatedAt), nil
}

func intPtrOrNil(v *int) interface{} {
	if v == nil {
		return nil
	}
	return *v
}

func nullIntPtr(v sql.NullInt64) *int {
	if !v.Valid {
		return nil
	}
	n := int(v.Int64)
	return &n
}
