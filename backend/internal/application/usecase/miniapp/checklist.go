package miniapp

import (
	"time"

	"v2/internal/application/dto"
	"v2/internal/application/port"
	"v2/internal/domain/entity"
	"v2/internal/domain/repository"
	"v2/internal/domain/valueobject"
	pkger "v2/internal/pkg/errors"
)

// ChecklistService — ежедневный чек-лист (привычки + оценки).
type ChecklistService struct {
	users        repository.UserRepository
	habits       repository.HabitRepository
	productivity repository.ProductivityRepository
	timeProvider port.TimeProvider
	lifeEval     *LifeEvaluator
}

func NewChecklistService(
	users repository.UserRepository,
	habits repository.HabitRepository,
	productivity repository.ProductivityRepository,
	tp port.TimeProvider,
) *ChecklistService {
	return &ChecklistService{
		users:        users,
		habits:       habits,
		productivity: productivity,
		timeProvider: tp,
		lifeEval:     NewLifeEvaluator(habits),
	}
}

func (s *ChecklistService) GetToday(telegramID int64) (dto.TodayChecklistResponse, error) {
	user, loc, today, err := s.userToday(telegramID)
	if err != nil {
		return dto.TodayChecklistResponse{}, err
	}
	if err := s.lifeEval.EvaluateForUser(user, s.timeProvider.NowUTC()); err != nil {
		return dto.TodayChecklistResponse{}, err
	}

	hs, err := s.habits.ListByUser(user.ID(), false)
	if err != nil {
		return dto.TodayChecklistResponse{}, err
	}

	items := make([]dto.ChecklistHabitItem, 0, len(hs))
	for _, h := range hs {
		due := h.IsDueOnCalendarDay(today, loc)
		completed := h.IsCompletedOnCalendarDay(today, loc)
		if !due && !completed {
			continue
		}
		items = append(items, dto.ChecklistHabitItem{
			ID:             string(h.ID()),
			Title:          h.Title(),
			CompletedToday: completed,
			DueToday:       due,
		})
	}

	resp := dto.TodayChecklistResponse{
		Date:   today.Format("2006-01-02"),
		Habits: items,
	}

	record, err := s.productivity.GetByUserAndDate(user.ID(), today)
	if err != nil {
		return dto.TodayChecklistResponse{}, err
	}
	if record != nil {
		sc := record.Score().Int()
		resp.ProductivityScore = &sc
		if record.Wellbeing() != nil {
			w := *record.Wellbeing()
			resp.WellbeingScore = &w
		}
		if record.Mood() != nil {
			m := *record.Mood()
			resp.MoodScore = &m
		}
	}

	return resp, nil
}

func (s *ChecklistService) SaveToday(telegramID int64, req dto.SaveChecklistRequest) (dto.SaveChecklistResponse, error) {
	if req.ProductivityScore < 1 || req.ProductivityScore > 10 {
		return dto.SaveChecklistResponse{}, pkger.NewValidation("productivity_score must be between 1 and 10")
	}
	if req.WellbeingScore < 1 || req.WellbeingScore > 5 {
		return dto.SaveChecklistResponse{}, pkger.NewValidation("wellbeing_score must be between 1 and 5")
	}
	if req.MoodScore < 1 || req.MoodScore > 5 {
		return dto.SaveChecklistResponse{}, pkger.NewValidation("mood_score must be between 1 and 5")
	}

	sc, err := valueobject.NewProductivityScore(req.ProductivityScore)
	if err != nil {
		return dto.SaveChecklistResponse{}, err
	}

	user, loc, today, err := s.userToday(telegramID)
	if err != nil {
		return dto.SaveChecklistResponse{}, err
	}

	if err := s.syncHabitCompletions(user.ID(), req.CompletedHabitIDs, today, loc); err != nil {
		return dto.SaveChecklistResponse{}, err
	}

	now := s.timeProvider.NowUTC()
	cutoff := today.AddDate(0, -productivityRetentionMonths, 0)
	if err := s.productivity.DeleteOlderThanForUser(user.ID(), cutoff); err != nil {
		return dto.SaveChecklistResponse{}, err
	}

	existing, err := s.productivity.GetByUserAndDate(user.ID(), today)
	if err != nil {
		return dto.SaveChecklistResponse{}, err
	}

	var record *entity.DailyProductivity
	if existing != nil {
		existing.UpdateAll(sc, req.WellbeingScore, req.MoodScore, now)
		record = existing
	} else {
		record = entity.NewDailyProductivity(user.ID(), today, sc, now)
		record.UpdateWellbeingMood(req.WellbeingScore, req.MoodScore, now)
	}

	if err := s.productivity.Upsert(record); err != nil {
		return dto.SaveChecklistResponse{}, err
	}

	return dto.SaveChecklistResponse{
		Date:              today.Format("2006-01-02"),
		ProductivityScore: req.ProductivityScore,
		WellbeingScore:    req.WellbeingScore,
		MoodScore:         req.MoodScore,
	}, nil
}

func (s *ChecklistService) syncHabitCompletions(userID int64, completedIDs []string, today time.Time, loc *time.Location) error {
	want := make(map[string]struct{}, len(completedIDs))
	for _, id := range completedIDs {
		want[id] = struct{}{}
	}

	hs, err := s.habits.ListByUser(userID, false)
	if err != nil {
		return err
	}

	dayStart := time.Date(today.Year(), today.Month(), today.Day(), 0, 0, 0, 0, loc).UTC()
	dayEnd := dayStart.Add(24 * time.Hour)
	now := s.timeProvider.NowUTC().In(loc)

	for _, h := range hs {
		id := string(h.ID())
		_, shouldComplete := want[id]
		has := h.IsCompletedOnCalendarDay(today, loc)

		if shouldComplete && !has {
			if !h.IsDueOnCalendarDay(today, loc) {
				return pkger.NewValidation("habit %q is not due today", h.Title())
			}
		}

		switch {
		case shouldComplete && !has:
			if err := completeHabitForDay(s.habits, h, today, loc, now); err != nil {
				return err
			}
		case !shouldComplete && has:
			if err := s.habits.DeleteHistoryBetween(h.ID(), dayStart, dayEnd); err != nil {
				return err
			}
			if err := s.habits.DeleteWidgetProgress(h.ID(), today); err != nil {
				return err
			}
			h.RemoveCompletionsOnCalendarDay(today, loc)
			if err := s.habits.Update(h); err != nil {
				return err
			}
		}
	}
	return nil
}

func (s *ChecklistService) userToday(telegramID int64) (*entity.User, *time.Location, time.Time, error) {
	user, err := s.users.GetByTelegramID(telegramID)
	if err != nil {
		return nil, nil, time.Time{}, err
	}
	if user == nil {
		return nil, nil, time.Time{}, pkger.NewNotFound("user not found")
	}
	loc := loadLocation(user.Timezone())
	today := dateOnlyLocal(s.timeProvider.NowUTC().In(loc))
	return user, loc, today, nil
}
