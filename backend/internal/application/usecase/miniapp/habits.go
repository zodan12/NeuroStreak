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
}

func NewHabitsService(users repository.UserRepository, habits repository.HabitRepository) *HabitsService {
	return &HabitsService{users: users, habits: habits}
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
	hs, err := s.habits.ListByUser(user.ID(), false)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	out := make([]dto.HabitResponse, 0, len(hs))
	for _, h := range hs {
		out = append(out, habitToResponse(h, now))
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
	return habitToResponse(habit, time.Now().UTC()), nil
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
	habit, err := entity.NewHabit(user.ID(), title, totalDays, now)
	if err != nil {
		return dto.HabitResponse{}, err
	}
	if err := s.habits.Create(habit); err != nil {
		return dto.HabitResponse{}, err
	}
	return habitToResponse(habit, now), nil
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

	if err := s.habits.Update(habit); err != nil {
		return dto.HabitResponse{}, err
	}
	return habitToResponse(habit, time.Now().UTC()), nil
}

func (s *HabitsService) Delete(telegramID int64, habitID string) error {
	user, err := s.resolveUser(telegramID)
	if err != nil {
		return err
	}
	return s.habits.Delete(valueobject.HabitID(habitID), user.ID())
}
