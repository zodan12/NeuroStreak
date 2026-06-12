package miniapp

import (
	"strings"
	"time"

	"v2/internal/application/dto"
	"v2/internal/domain/entity"
	"v2/internal/domain/repository"
	"v2/internal/domain/valueobject"
	pkger "v2/internal/pkg/errors"
)

const HabitExistsCode = "habit_exists"

// HabitsService — CRUD привычек для Mini App.
type HabitsService struct {
	users  repository.UserRepository
	habits repository.HabitRepository
	lives  *LifeService
}

func NewHabitsService(users repository.UserRepository, habits repository.HabitRepository) *HabitsService {
	return &HabitsService{
		users:  users,
		habits: habits,
		lives:  NewLifeService(users, habits),
	}
}

func (s *HabitsService) resolveUser(telegramID int64) (*entity.User, error) {
	user, err := s.users.GetByTelegramID(telegramID)
	if err != nil {
		return nil, err
	}
	if user == nil {
		return nil, pkger.NewNotFound("user not found")
	}
	return user, nil
}

func (s *HabitsService) List(telegramID int64) ([]dto.HabitResponse, error) {
	user, err := s.resolveUser(telegramID)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	if err := s.lives.eval.EvaluateForUser(user, now); err != nil {
		return nil, err
	}
	hs, err := s.habits.ListByUser(user.ID(), false)
	if err != nil {
		return nil, err
	}
	loc := loadLocation(user.Timezone())
	today := dateOnlyLocal(now.In(loc))
	out := make([]dto.HabitResponse, 0, len(hs))
	for _, h := range hs {
		resp := habitToResponse(h, now, loc)
		progress, err := s.widgetProgressForToday(h, today, now)
		if err != nil {
			return nil, err
		}
		resp.WidgetToday = widgetTodayToDTO(progress, h.WidgetConfig(), now)
		out = append(out, resp)
	}
	return out, nil
}

func (s *HabitsService) Get(telegramID int64, habitID string) (dto.HabitResponse, error) {
	user, err := s.resolveUser(telegramID)
	if err != nil {
		return dto.HabitResponse{}, err
	}
	habit, err := s.habits.GetByID(valueobject.HabitID(habitID))
	if err != nil {
		return dto.HabitResponse{}, err
	}
	if habit.UserID() != user.ID() || habit.IsArchived() {
		return dto.HabitResponse{}, pkger.NewNotFound("habit not found")
	}
	now := time.Now().UTC()
	if err := s.lives.eval.EvaluateForUser(user, now); err != nil {
		return dto.HabitResponse{}, err
	}
	habit, err = s.habits.GetByID(valueobject.HabitID(habitID))
	if err != nil {
		return dto.HabitResponse{}, err
	}
	loc := loadLocation(user.Timezone())
	resp := habitToResponse(habit, now, loc)
	progress, err := s.widgetProgressForToday(habit, dateOnlyLocal(now.In(loc)), now)
	if err != nil {
		return dto.HabitResponse{}, err
	}
	resp.WidgetToday = widgetTodayToDTO(progress, habit.WidgetConfig(), now)
	return resp, nil
}

func (s *HabitsService) Create(telegramID int64, req dto.CreateHabitRequest) (dto.HabitResponse, error) {
	title := strings.TrimSpace(req.Title)
	if title == "" {
		return dto.HabitResponse{}, pkger.NewValidation("title is required")
	}

	totalDays := req.TotalDays
	if totalDays == 0 {
		totalDays = defaultHabitTotalDays
	}
	if totalDays < minHabitTotalDays || totalDays > maxHabitTotalDays {
		return dto.HabitResponse{}, pkger.NewValidation("total_days must be between 1 and 365")
	}

	recurrence := valueobject.DefaultRecurrence()
	if req.Recurrence != nil {
		recurrence = dto.RecurrenceFromDTO(*req.Recurrence)
	}
	if err := recurrence.Validate(); err != nil {
		return dto.HabitResponse{}, err
	}
	widgetConfig := valueobject.DefaultWidgetConfig()
	if req.WidgetConfig != nil {
		widgetConfig = dto.WidgetConfigFromDTO(*req.WidgetConfig)
	}
	if err := widgetConfig.Validate(); err != nil {
		return dto.HabitResponse{}, err
	}

	user, err := s.resolveUser(telegramID)
	if err != nil {
		return dto.HabitResponse{}, err
	}

	exists, err := s.habits.ExistsByUserAndTitle(user.ID(), title)
	if err != nil {
		return dto.HabitResponse{}, err
	}
	if exists {
		return dto.HabitResponse{}, pkger.NewConflict(HabitExistsCode, "Такая привычка уже есть")
	}

	now := time.Now().UTC()
	habit, err := entity.NewHabit(user.ID(), title, totalDays, recurrence, widgetConfig, now)
	if err != nil {
		return dto.HabitResponse{}, err
	}
	if err := s.habits.Create(habit); err != nil {
		return dto.HabitResponse{}, err
	}
	loc := loadLocation(user.Timezone())
	resp := habitToResponse(habit, now, loc)
	progress, err := s.widgetProgressForToday(habit, dateOnlyLocal(now.In(loc)), now)
	if err != nil {
		return dto.HabitResponse{}, err
	}
	resp.WidgetToday = widgetTodayToDTO(progress, habit.WidgetConfig(), now)
	return resp, nil
}

func (s *HabitsService) Update(telegramID int64, habitID string, req dto.UpdateHabitRequest) (dto.HabitResponse, error) {
	user, err := s.resolveUser(telegramID)
	if err != nil {
		return dto.HabitResponse{}, err
	}

	habit, err := s.habits.GetByID(valueobject.HabitID(habitID))
	if err != nil {
		return dto.HabitResponse{}, err
	}
	if habit.UserID() != user.ID() || habit.IsArchived() {
		return dto.HabitResponse{}, pkger.NewNotFound("habit not found")
	}

	if t := strings.TrimSpace(req.Title); t != "" {
		normNew := strings.ToLower(t)
		normOld := strings.ToLower(strings.TrimSpace(habit.Title()))
		if normNew != normOld {
			exists, err := s.habits.ExistsByUserAndTitle(user.ID(), t)
			if err != nil {
				return dto.HabitResponse{}, err
			}
			if exists {
				return dto.HabitResponse{}, pkger.NewConflict(HabitExistsCode, "Такая привычка уже есть")
			}
		}
		habit.SetTitle(t)
	}

	habit.SetDescription(strings.TrimSpace(req.Description))
	if req.WidgetConfig != nil {
		cfg := dto.WidgetConfigFromDTO(*req.WidgetConfig)
		if err := cfg.Validate(); err != nil {
			return dto.HabitResponse{}, err
		}
		habit.SetWidgetConfig(cfg)
	}

	if err := s.habits.Update(habit); err != nil {
		return dto.HabitResponse{}, err
	}
	now := time.Now().UTC()
	loc := loadLocation(user.Timezone())
	resp := habitToResponse(habit, now, loc)
	progress, err := s.widgetProgressForToday(habit, dateOnlyLocal(now.In(loc)), now)
	if err != nil {
		return dto.HabitResponse{}, err
	}
	resp.WidgetToday = widgetTodayToDTO(progress, habit.WidgetConfig(), now)
	return resp, nil
}

func (s *HabitsService) Delete(telegramID int64, habitID string) error {
	user, err := s.resolveUser(telegramID)
	if err != nil {
		return err
	}
	return s.habits.Delete(valueobject.HabitID(habitID), user.ID())
}

func (s *HabitsService) LifeAlerts(telegramID int64) ([]dto.LifeAlertResponse, error) {
	return s.lives.ListUnreadAlerts(telegramID, time.Now().UTC())
}

func (s *HabitsService) DismissLifeAlerts(telegramID int64, ids []int64) error {
	return s.lives.DismissAlerts(telegramID, ids)
}

func (s *HabitsService) widgetProgressForToday(habit *entity.Habit, today time.Time, now time.Time) (*entity.HabitWidgetProgress, error) {
	progress, err := s.habits.GetWidgetProgress(habit.ID(), today)
	if err != nil {
		return nil, err
	}
	if progress == nil && habit.WidgetConfig().Normalized().Kind != valueobject.WidgetKindNone {
		progress = entity.NewHabitWidgetProgress(string(habit.ID()), today)
		progress.Reset(now)
	}
	return progress, nil
}

func (s *HabitsService) UpdateWidgetProgress(
	telegramID int64,
	habitID string,
	req dto.UpdateHabitWidgetProgressRequest,
) (dto.HabitResponse, error) {
	user, err := s.resolveUser(telegramID)
	if err != nil {
		return dto.HabitResponse{}, err
	}
	habit, err := s.habits.GetByID(valueobject.HabitID(habitID))
	if err != nil {
		return dto.HabitResponse{}, err
	}
	if habit.UserID() != user.ID() || habit.IsArchived() {
		return dto.HabitResponse{}, pkger.NewNotFound("habit not found")
	}

	cfg := habit.WidgetConfig().Normalized()
	if cfg.Kind == valueobject.WidgetKindNone {
		return dto.HabitResponse{}, pkger.NewValidation("habit widget is disabled")
	}

	loc := loadLocation(user.Timezone())
	now := time.Now().UTC()
	today := dateOnlyLocal(now.In(loc))
	progress, err := s.habits.GetWidgetProgress(habit.ID(), today)
	if err != nil {
		return dto.HabitResponse{}, err
	}
	if progress == nil {
		progress = entity.NewHabitWidgetProgress(string(habit.ID()), today)
		progress.Reset(now)
	}

	switch req.Action {
	case "increment":
		if cfg.Kind != valueobject.WidgetKindCounter {
			return dto.HabitResponse{}, pkger.NewValidation("increment is only allowed for counter widget")
		}
		progress.Increment(req.Delta, now)
	case "start":
		if cfg.Kind != valueobject.WidgetKindTimer {
			return dto.HabitResponse{}, pkger.NewValidation("start is only allowed for timer widget")
		}
		progress.StartTimer(now)
	case "stop":
		if cfg.Kind != valueobject.WidgetKindTimer {
			return dto.HabitResponse{}, pkger.NewValidation("stop is only allowed for timer widget")
		}
		progress.StopTimer(now)
	case "sync":
		if cfg.Kind != valueobject.WidgetKindTimer {
			return dto.HabitResponse{}, pkger.NewValidation("sync is only allowed for timer widget")
		}
		progress.SyncTimer(now)
	default:
		return dto.HabitResponse{}, pkger.NewValidation("invalid widget action")
	}

	if err := s.habits.UpsertWidgetProgress(progress); err != nil {
		return dto.HabitResponse{}, err
	}
	if progress.EffectiveValue(now) >= cfg.Target {
		if err := completeHabitForDay(s.habits, habit, today, loc, now); err != nil {
			return dto.HabitResponse{}, err
		}
	}

	resp := habitToResponse(habit, now, loc)
	resp.WidgetToday = widgetTodayToDTO(progress, cfg, now)
	return resp, nil
}
