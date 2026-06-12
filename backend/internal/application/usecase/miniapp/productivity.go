package miniapp

import (
	"fmt"
	"time"

	"v2/internal/application/dto"
	"v2/internal/application/port"
	"v2/internal/domain/entity"
	"v2/internal/domain/repository"
	"v2/internal/domain/valueobject"
	pkger "v2/internal/pkg/errors"
)

const (
	productivityRetentionMonths = 3
	maxWeekOffset               = 12
	AlreadyRatedCode            = "already_rated_today"
)

var monthNamesRu = []string{
	"", "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
	"Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
}

// ProductivityService — оценки продуктивности и статистика.
type ProductivityService struct {
	users        repository.UserRepository
	productivity repository.ProductivityRepository
	timeProvider port.TimeProvider
}

func NewProductivityService(
	users repository.UserRepository,
	productivity repository.ProductivityRepository,
	tp port.TimeProvider,
) *ProductivityService {
	return &ProductivityService{users: users, productivity: productivity, timeProvider: tp}
}

func (s *ProductivityService) ListMonths(telegramID int64) (dto.ProductivityMonthsResponse, error) {
	user, err := s.resolveUser(telegramID)
	if err != nil {
		return dto.ProductivityMonthsResponse{}, err
	}
	now := s.timeProvider.NowUTC().In(loadLocation(user.Timezone()))
	months := make([]dto.MonthOption, 0, 3)
	for i := 0; i < 3; i++ {
		t := now.AddDate(0, -i, 0)
		y, m, _ := t.Date()
		months = append(months, dto.MonthOption{
			Year:  y,
			Month: int(m),
			Label: fmt.Sprintf("%s %d", monthNamesRu[int(m)], y),
		})
	}
	return dto.ProductivityMonthsResponse{Months: months}, nil
}

func (s *ProductivityService) GetStats(telegramID int64, period dto.ProductivityPeriod, year, month, weekOffset int) (dto.ProductivityStatsResponse, error) {
	user, err := s.resolveUser(telegramID)
	if err != nil {
		return dto.ProductivityStatsResponse{}, err
	}
	loc := loadLocation(user.Timezone())
	now := s.timeProvider.NowUTC().In(loc)
	today := dateOnlyLocal(now)

	if weekOffset < 0 {
		weekOffset = 0
	}
	if weekOffset > maxWeekOffset {
		weekOffset = maxWeekOffset
	}

	from, to, respYear, respMonth, err := s.resolveRange(period, year, month, weekOffset, today, loc)
	if err != nil {
		return dto.ProductivityStatsResponse{}, err
	}

	if err := s.productivity.DeleteOlderThanForUser(user.ID(), today.AddDate(0, -productivityRetentionMonths, 0)); err != nil {
		return dto.ProductivityStatsResponse{}, err
	}

	records, err := s.productivity.ListByUserAndDateRange(user.ID(), from, to)
	if err != nil {
		return dto.ProductivityStatsResponse{}, err
	}
	byDate := make(map[string]*entity.DailyProductivity, len(records))
	for _, r := range records {
		byDate[r.RatingDate().Format("2006-01-02")] = r
	}

	points := make([]dto.ProductivityPoint, 0)
	for d := from; !d.After(to); d = d.AddDate(0, 0, 1) {
		ds := d.Format("2006-01-02")
		var score, wellbeing, mood *int
		if rec, ok := byDate[ds]; ok {
			sc := rec.Score().Int()
			score = &sc
			if rec.Wellbeing() != nil {
				w := *rec.Wellbeing()
				wellbeing = &w
			}
			if rec.Mood() != nil {
				m := *rec.Mood()
				mood = &m
			}
		}
		points = append(points, dto.ProductivityPoint{
			Date:           ds,
			Score:          score,
			WellbeingScore: wellbeing,
			MoodScore:      mood,
			IsToday:        ds == today.Format("2006-01-02"),
		})
	}

	// Оценка за сегодня — всегда отдельно, даже если сегодня вне выбранного диапазона.
	var todayScore, todayWellbeing, todayMood *int
	todayKey := today.Format("2006-01-02")
	if rec, ok := byDate[todayKey]; ok {
		sc := rec.Score().Int()
		todayScore = &sc
		if rec.Wellbeing() != nil {
			w := *rec.Wellbeing()
			todayWellbeing = &w
		}
		if rec.Mood() != nil {
			m := *rec.Mood()
			todayMood = &m
		}
	} else {
		todayRecord, err := s.productivity.GetByUserAndDate(user.ID(), today)
		if err != nil {
			return dto.ProductivityStatsResponse{}, err
		}
		if todayRecord != nil {
			sc := todayRecord.Score().Int()
			todayScore = &sc
			if todayRecord.Wellbeing() != nil {
				w := *todayRecord.Wellbeing()
				todayWellbeing = &w
			}
			if todayRecord.Mood() != nil {
				m := *todayRecord.Mood()
				todayMood = &m
			}
		}
	}

	return dto.ProductivityStatsResponse{
		Period:         period,
		Year:           respYear,
		Month:          respMonth,
		WeekOffset:     weekOffset,
		From:           from.Format("2006-01-02"),
		To:             to.Format("2006-01-02"),
		Today:          today.Format("2006-01-02"),
		TodayScore:     todayScore,
		TodayWellbeing: todayWellbeing,
		TodayMood:      todayMood,
		Points:         points,
	}, nil
}

func (s *ProductivityService) SaveToday(telegramID int64, score int) (dto.SaveProductivityResponse, error) {
	user, err := s.resolveUser(telegramID)
	if err != nil {
		return dto.SaveProductivityResponse{}, err
	}
	sc, err := valueobject.NewProductivityScore(score)
	if err != nil {
		return dto.SaveProductivityResponse{}, err
	}

	loc := loadLocation(user.Timezone())
	now := s.timeProvider.NowUTC()
	today := dateOnlyLocal(now.In(loc))

	cutoff := today.AddDate(0, -productivityRetentionMonths, 0)
	if err := s.productivity.DeleteOlderThanForUser(user.ID(), cutoff); err != nil {
		return dto.SaveProductivityResponse{}, err
	}

	existing, err := s.productivity.GetByUserAndDate(user.ID(), today)
	if err != nil {
		return dto.SaveProductivityResponse{}, err
	}

	var record *entity.DailyProductivity
	if existing != nil {
		existing.UpdateScore(sc, now)
		record = existing
	} else {
		record = entity.NewDailyProductivity(user.ID(), today, sc, now)
	}

	if err := s.productivity.Upsert(record); err != nil {
		return dto.SaveProductivityResponse{}, err
	}

	return dto.SaveProductivityResponse{
		Date:  today.Format("2006-01-02"),
		Score: sc.Int(),
	}, nil
}

func (s *ProductivityService) resolveUser(telegramID int64) (*entity.User, error) {
	user, err := s.users.GetByTelegramID(telegramID)
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, pkger.NewNotFound("user not found")
	}
	return user, nil
}

func (s *ProductivityService) resolveRange(
	period dto.ProductivityPeriod,
	year, month, weekOffset int,
	today time.Time,
	loc *time.Location,
) (from, to time.Time, respYear, respMonth int, err error) {
	switch period {
	case dto.PeriodWeek:
		to = today.AddDate(0, 0, -weekOffset*7)
		from = to.AddDate(0, 0, -6)
	case dto.PeriodTwoWeeks:
		to = today.AddDate(0, 0, -weekOffset*14)
		from = to.AddDate(0, 0, -13)
	case dto.PeriodMonth:
		if year == 0 || month == 0 {
			y, m, _ := today.Date()
			year, month = y, int(m)
		}
		if month < 1 || month > 12 {
			return time.Time{}, time.Time{}, 0, 0, pkger.NewValidation("invalid month")
		}
		from = time.Date(year, time.Month(month), 1, 0, 0, 0, 0, loc)
		to = from.AddDate(0, 1, -1)
		if to.After(today) {
			to = today
		}
		respYear, respMonth = year, month
	default:
		return time.Time{}, time.Time{}, 0, 0, pkger.NewValidation("invalid period")
	}
	return from, to, respYear, respMonth, nil
}

func loadLocation(tz string) *time.Location {
	loc, err := time.LoadLocation(tz)
	if err != nil {
		return time.UTC
	}
	return loc
}

func dateOnlyLocal(t time.Time) time.Time {
	y, m, d := t.Date()
	return time.Date(y, m, d, 0, 0, 0, 0, t.Location())
}
