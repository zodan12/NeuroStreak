package miniapp

import (
	"strings"

	"v2/internal/application/dto"
	"v2/internal/domain/entity"
	"v2/internal/domain/repository"
	pkger "v2/internal/pkg/errors"
)

// UserService — синхронизация профиля Telegram-пользователя.
type UserService struct {
	users repository.UserRepository
}

func NewUserService(users repository.UserRepository) *UserService {
	return &UserService{users: users}
}

type TelegramUser struct {
	ID        int64
	FirstName string
	LastName  string
	Username  string
	PhotoURL  string
}

func (s *UserService) Sync(tg TelegramUser, timezone string) (dto.UserResponse, error) {
	if timezone == "" {
		timezone = "UTC"
	}

	user, err := s.users.GetByTelegramID(tg.ID)
	if err != nil {
		return dto.UserResponse{}, err
	}

	if user == nil {
		user = entity.NewUser(tg.ID, timezone)
	} else if strings.TrimSpace(timezone) != "" {
		user.SetTimezone(timezone)
	}

	user.SetProfile(tg.FirstName, tg.LastName, tg.Username, tg.PhotoURL)
	if err := s.users.Save(user); err != nil {
		return dto.UserResponse{}, err
	}
	return userToResponse(user), nil
}

func (s *UserService) Get(telegramID int64) (dto.UserResponse, error) {
	user, err := s.users.GetByTelegramID(telegramID)
	if err != nil {
		return dto.UserResponse{}, err
	}
	if user == nil {
		return dto.UserResponse{}, pkger.NewNotFound("user not found")
	}
	return userToResponse(user), nil
}
